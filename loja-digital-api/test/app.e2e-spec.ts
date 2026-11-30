import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHmac } from 'crypto';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

// Requires a real PostgreSQL reachable through DATABASE_URL.
// NODE_ENV and WEBHOOK_SECRET are set in test/jest-e2e.setup.ts, which runs
// before this file is imported (see the comment there for why that matters).

describe('Loja Digital API (e2e)', () => {
  let app: INestApplication;
  const email = `e2e-${Date.now()}@example.com`;
  const password = 'senha-forte-123';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ rawBody: true });
    configureApp(app);
    await app.init();
    // NODE_ENV=test disables migrationsRun, so run them here.
    const ds = app.get(DataSource);
    await ds.runMigrations(); // idempotent
  });

  afterAll(() => app.close());

  const sign = (body: string) => createHmac('sha256', process.env.WEBHOOK_SECRET!).update(body).digest('hex');

  it('GET /api/health', () => request(app.getHttpServer()).get('/api/health').expect(200, { ok: true }));

  it('GET /api/products lists the seeded products', async () => {
    const res = await request(app.getHttpServer()).get('/api/products').expect(200);
    expect(res.body).toHaveLength(3);
    expect(res.body[0]).toEqual(expect.objectContaining({ name: 'E-book Node.js', priceCents: 4990 }));
    await request(app.getHttpServer()).get('/api/products/9999').expect(404);
  });

  it('full flow: register, me, order, pay (simulate + webhook), list, logout', async () => {
    const agent = request.agent(app.getHttpServer());

    await agent.get('/api/auth/me').expect(401);
    await agent.post('/api/auth/register').send({ email: 'not-an-email', password }).expect(400);
    const reg = await agent.post('/api/auth/register').send({ email, password }).expect(201);
    expect(reg.body).toEqual({ id: expect.any(Number), email });
    expect(reg.headers['set-cookie'][0]).toMatch(/access_token=.*HttpOnly/i);
    await request(app.getHttpServer()).post('/api/auth/register').send({ email, password }).expect(409);

    await agent.get('/api/auth/me').expect(200, reg.body);

    await agent.post('/api/orders').send({ productId: 9999 }).expect(404);
    await agent.post('/api/orders').send({ productId: 'x' }).expect(400);
    const order = await agent.post('/api/orders').send({ productId: 1 }).expect(201);
    expect(order.body).toEqual({ id: expect.any(Number), productId: 1, status: 'pending' });

    await agent.post(`/api/orders/${order.body.id}/simulate-payment`).expect(200, { id: order.body.id, status: 'paid' });

    // second order paid through the webhook, twice (idempotent)
    const second = await agent.post('/api/orders').send({ productId: 2 }).expect(201);
    const payload = JSON.stringify({ orderId: second.body.id });
    const hook = () =>
      request(app.getHttpServer())
        .post('/api/webhooks/payment')
        .set('Content-Type', 'application/json')
        .set('x-signature', sign(payload))
        .send(payload);
    await hook().expect(200, { ok: true });
    await hook().expect(200, { ok: true });

    const list = await agent.get('/api/orders').expect(200);
    expect(list.body.map((o: { id: number }) => o.id)).toEqual([second.body.id, order.body.id]);
    expect(list.body.every((o: { status: string }) => o.status === 'paid')).toBe(true);
    expect(list.body[0]).toEqual(expect.objectContaining({ productName: 'Curso Docker', priceCents: 9990 }));

    // another user cannot pay this order
    const other = request.agent(app.getHttpServer());
    await other.post('/api/auth/register').send({ email: `o-${email}`, password }).expect(201);
    await other.post(`/api/orders/${order.body.id}/simulate-payment`).expect(404);

    await agent.post('/api/auth/logout').expect(204);
    await request(app.getHttpServer()).post('/api/auth/login').send({ email, password: 'wrong-password' }).expect(401);
    await request(app.getHttpServer()).post('/api/auth/login').send({ email, password }).expect(200);
  });

  it('webhook: 401 bad signature, 400 bad body, 404 unknown order', async () => {
    const send = (payload: string, signature: string) =>
      request(app.getHttpServer())
        .post('/api/webhooks/payment')
        .set('Content-Type', 'application/json')
        .set('x-signature', signature)
        .send(payload);
    const ok = JSON.stringify({ orderId: 1 });
    await send(ok, 'abcd').expect(401);
    await send(ok, sign('other')).expect(401);
    const bad = JSON.stringify({ orderId: 'x' });
    await send(bad, sign(bad)).expect(400);
    const missing = JSON.stringify({ orderId: 999999 });
    await send(missing, sign(missing)).expect(404);
  });
});
