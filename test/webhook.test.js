const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { createApp } = require('../src/app');
const { pool, init } = require('../src/db');

let server, base, orderId;
const secret = process.env.WEBHOOK_SECRET || 'dev-webhook-secret';
const sign = (body) => crypto.createHmac('sha256', secret).update(body).digest('hex');
const post = (body, sig) => fetch(`${base}/webhooks/payment`, {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-signature': sig }, body,
});
const status = async () => (await pool.query('SELECT status FROM orders WHERE id=$1', [orderId])).rows[0].status;

before(async () => {
  await init();
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}`;
  const email = `wh-${Date.now()}@test.com`;
  const u = await pool.query("INSERT INTO users (email, password_hash) VALUES ($1, 'x') RETURNING id", [email]);
  const p = await pool.query('SELECT id FROM products LIMIT 1');
  const o = await pool.query('INSERT INTO orders (user_id, product_id) VALUES ($1, $2) RETURNING id', [u.rows[0].id, p.rows[0].id]);
  orderId = o.rows[0].id;
});

after(async () => { server.close(); await pool.end(); });

test('invalid signature -> 401 and order stays pending', async () => {
  const body = JSON.stringify({ orderId });
  assert.strictEqual((await post(body, 'abc')).status, 401);
  assert.strictEqual((await post(body, sign('other'))).status, 401);
  assert.strictEqual(await status(), 'pending');
});

test('valid signature -> 200 and paid; repeat -> 200', async () => {
  const body = JSON.stringify({ orderId });
  assert.strictEqual((await post(body, sign(body))).status, 200);
  assert.strictEqual(await status(), 'paid');
  assert.strictEqual((await post(body, sign(body))).status, 200);
});

test('unknown order -> 404', async () => {
  const body = JSON.stringify({ orderId: 999999999 });
  assert.strictEqual((await post(body, sign(body))).status, 404);
});
