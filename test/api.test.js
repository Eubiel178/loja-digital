const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');
const { init, pool } = require('../src/db');

let server, base, cookie = '';
const email = `t${Date.now()}@example.com`;
const password = 'senha12345';

const call = async (method, path, body) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie && { cookie }) },
    body: body && JSON.stringify(body),
  });
  const set = res.headers.get('set-cookie');
  if (set) cookie = set.split(';')[0];
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
};

before(async () => {
  await init();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await pool.end();
});

test('/api/orders sem login retorna 401', async () => {
  const r = await call('GET', '/api/orders');
  assert.strictEqual(r.status, 401);
  assert.ok(r.body.error);
});

test('fluxo completo: register, me, products, pedido, pagamento', async () => {
  let r = await call('POST', '/api/auth/register', { email, password });
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.body.email, email);

  r = await call('GET', '/api/auth/me');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body.email, email);

  r = await call('GET', '/api/products');
  assert.strictEqual(r.status, 200);
  assert.ok(r.body.length > 0 && Number.isInteger(r.body[0].priceCents));
  const productId = r.body[0].id;

  r = await call('POST', '/api/orders', { productId });
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.body.status, 'pending');
  const orderId = r.body.id;

  r = await call('GET', '/api/orders');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.body[0].id, orderId);
  assert.strictEqual(r.body[0].status, 'pending');

  r = await call('POST', `/api/orders/${orderId}/simulate-payment`);
  assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(r.body, { id: orderId, status: 'paid' });

  r = await call('GET', '/api/orders');
  assert.strictEqual(r.body[0].status, 'paid');
});

test('login com senha errada retorna 401', async () => {
  cookie = '';
  const r = await call('POST', '/api/auth/login', { email, password: 'errada123' });
  assert.strictEqual(r.status, 401);
  assert.ok(r.body.error);
});
