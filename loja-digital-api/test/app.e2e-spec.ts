import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import Stripe from 'stripe';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { STRIPE_CLIENT } from '../src/payments/stripe-client.provider';

// Requires a real PostgreSQL reachable through DATABASE_URL.
// NODE_ENV and the Stripe test keys are set in test/jest-e2e.setup.ts, which runs
// before this file is imported (see the comment there for why that matters).
//
// Only checkout.sessions.create/retrieve hit the network in real usage, so only those
// are mocked below. `webhooks` (signature generation/verification) is pure local crypto,
// so it runs for real — this is also how the guard itself behaves in production.

describe('Loja Digital API (e2e)', () => {
  let app: INestApplication;
  const email = `e2e-${Date.now()}@example.com`;
  const password = 'senha-forte-123';
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;
  const realStripe = new Stripe('sk_test_fake');

  // Prefixed with Date.now() so a local rerun against the same (not dropped) dev Postgres
  // volume never collides with external_id rows a previous run left behind.
  let sessionCounter = 0;
  const sessions = new Map<string, { status: string; payment_status: string }>();

  const stripeMock = {
    checkout: {
      sessions: {
        create: jest.fn(async () => {
          // The small delay widens the window between reading "no existing session" and
          // writing the new payment row — without the advisory lock, two concurrent checkout
          // requests both land here before either has inserted, and both create a session.
          await new Promise((r) => setTimeout(r, 30));
          const id = `cs_test_${Date.now()}_${++sessionCounter}`;
          sessions.set(id, { status: 'open', payment_status: 'unpaid' });
          return { id, url: `https://checkout.stripe.test/${id}`, status: 'open' };
        }),
        retrieve: jest.fn(async (id: string) => ({ id, ...sessions.get(id)! })),
      },
    },
    webhooks: realStripe.webhooks,
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STRIPE_CLIENT)
      .useValue(stripeMock)
      .compile();
    app = moduleRef.createNestApplication({ rawBody: true });
    configureApp(app);
    await app.init();
    // NODE_ENV=test disables migrationsRun, so run them here.
    const ds = app.get(DataSource);
    await ds.runMigrations(); // idempotent
  });

  afterAll(() => app.close());

  const webhookEvent = (sessionId: string, paymentStatus: string) => {
    const payload = JSON.stringify({
      id: 'evt_1',
      type: 'checkout.session.completed',
      data: { object: { id: sessionId, payment_status: paymentStatus } },
    });
    const signature = realStripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret });
    return { payload, signature };
  };

  const hook = (payload: string, signature: string) =>
    request(app.getHttpServer())
      .post('/api/webhooks/stripe')
      .set('Content-Type', 'application/json')
      .set('stripe-signature', signature)
      .send(payload);

  it('GET /api/health', () => request(app.getHttpServer()).get('/api/health').expect(200, { ok: true }));

  it('GET /api/products lists the seeded products', async () => {
    const res = await request(app.getHttpServer()).get('/api/products').expect(200);
    expect(res.body).toHaveLength(3);
    expect(res.body[0]).toEqual(expect.objectContaining({ name: 'E-book Node.js', priceCents: 4990 }));
    await request(app.getHttpServer()).get('/api/products/9999').expect(404);
  });

  it('full flow: register, me, order, checkout (idempotent), webhook pays it, list, logout', async () => {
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

    const checkout = await agent.post(`/api/orders/${order.body.id}/checkout`).expect(200);
    expect(checkout.body.checkoutUrl).toMatch(/^https:\/\/checkout\.stripe\.test\/cs_test_/);

    // second call reuses the still-open session instead of creating another one
    const checkout2 = await agent.post(`/api/orders/${order.body.id}/checkout`).expect(200);
    expect(checkout2.body).toEqual(checkout.body);
    expect(stripeMock.checkout.sessions.create).toHaveBeenCalledTimes(1);

    const sessionId = checkout.body.checkoutUrl.split('/').pop();
    sessions.set(sessionId, { status: 'complete', payment_status: 'paid' });

    const { payload, signature } = webhookEvent(sessionId, 'paid');
    await hook(payload, signature).expect(200, { received: true });
    await hook(payload, signature).expect(200, { received: true }); // idempotent

    const list = await agent.get('/api/orders').expect(200);
    const found = list.body.find((o: { id: number }) => o.id === order.body.id);
    expect(found).toEqual(
      expect.objectContaining({ status: 'paid', payment: { status: 'paid', checkoutUrl: checkout.body.checkoutUrl } }),
    );

    // another user cannot check out or see this order's payment
    const other = request.agent(app.getHttpServer());
    await other.post('/api/auth/register').send({ email: `o-${email}`, password }).expect(201);
    await other.post(`/api/orders/${order.body.id}/checkout`).expect(404);
    await other.get(`/api/orders/${order.body.id}/payment`).expect(404);

    // checking out a paid order is rejected
    await agent.post(`/api/orders/${order.body.id}/checkout`).expect(409);

    const payment = await agent.get(`/api/orders/${order.body.id}/payment`).expect(200);
    expect(payment.body).toEqual({ status: 'paid', checkoutUrl: checkout.body.checkoutUrl });

    await agent.post('/api/auth/logout').expect(204);
    await request(app.getHttpServer()).post('/api/auth/login').send({ email, password: 'wrong-password' }).expect(401);
    await request(app.getHttpServer()).post('/api/auth/login').send({ email, password }).expect(200);
  });

  it('webhook: 401 bad signature, 200 no-op for an unknown or unpaid session', async () => {
    const { payload, signature } = webhookEvent('cs_unknown', 'paid');
    await hook(payload, 'bad-signature').expect(401);
    await hook(payload, signature).expect(200, { received: true }); // unknown session: acked, nothing to update

    sessions.set('cs_pending', { status: 'open', payment_status: 'unpaid' });
    const pendingEvent = webhookEvent('cs_pending', 'unpaid');
    await hook(pendingEvent.payload, pendingEvent.signature).expect(200, { received: true });
  });

  it('checkout: 409 when Stripe confirms payment before the webhook arrives, and the order is still marked paid', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/register').send({ email: `race2-${email}`, password }).expect(201);
    const order = await agent.post('/api/orders').send({ productId: 1 }).expect(201);

    const checkout = await agent.post(`/api/orders/${order.body.id}/checkout`).expect(200);
    const sessionId = checkout.body.checkoutUrl.split('/').pop();
    // Stripe already confirmed the payment, but the webhook hasn't arrived yet (never sent here).
    sessions.set(sessionId, { status: 'complete', payment_status: 'paid' });

    // This must not roll back the "mark paid" that createCheckout does on discovering this.
    await agent.post(`/api/orders/${order.body.id}/checkout`).expect(409);

    const list = await agent.get('/api/orders').expect(200);
    const found = list.body.find((o: { id: number }) => o.id === order.body.id);
    expect(found.status).toBe('paid');
  });

  it('checkout: two concurrent requests for the same order create only one Stripe session', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/register').send({ email: `race-${email}`, password }).expect(201);
    const order = await agent.post('/api/orders').send({ productId: 3 }).expect(201);

    const before = stripeMock.checkout.sessions.create.mock.calls.length;
    const [a, b] = await Promise.all([
      agent.post(`/api/orders/${order.body.id}/checkout`),
      agent.post(`/api/orders/${order.body.id}/checkout`),
    ]);

    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(a.body).toEqual(b.body);
    expect(stripeMock.checkout.sessions.create.mock.calls.length - before).toBe(1);
  });

  it('checkout: 404 for an order that does not exist', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/register').send({ email: `nf-${email}`, password }).expect(201);
    await agent.post('/api/orders/999999/checkout').expect(404);
    await agent.get('/api/orders/999999/payment').expect(404);
  });
});
