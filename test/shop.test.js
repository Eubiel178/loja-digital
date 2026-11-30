const { test, before, after } = require('node:test');
const assert = require('node:assert');
const bcrypt = require('bcryptjs');
const { createApp } = require('../src/app');
const db = require('../src/db');

let server, base, cookie;
const email = `shop-${Date.now()}@test.com`;

before(async () => {
  await db.init();
  const hash = await bcrypt.hash('secret123', 4);
  await db.query('INSERT INTO users (email, password_hash) VALUES ($1, $2)', [email, hash]);
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}`;
  const res = await fetch(`${base}/login`, {
    method: 'POST', redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ email, password: 'secret123' }),
  });
  cookie = res.headers.get('set-cookie').split(';')[0];
});

after(async () => {
  await db.query('DELETE FROM orders WHERE user_id = (SELECT id FROM users WHERE email = $1)', [email]);
  await db.query('DELETE FROM users WHERE email = $1', [email]);
  server.close();
  await db.pool.end();
});

test('GET / lists products', async () => {
  const html = await (await fetch(base + '/')).text();
  assert.match(html, /E-book Node\.js/);
});

test('/orders without login redirects to /login', async () => {
  const res = await fetch(base + '/orders', { redirect: 'manual' });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login');
});

test('checkout creates pending order', async () => {
  const res = await fetch(base + '/checkout/1', { method: 'POST', redirect: 'manual', headers: { cookie } });
  assert.equal(res.headers.get('location'), '/orders');
  const { rows } = await db.query(
    "SELECT 1 FROM orders o JOIN users u ON u.id = o.user_id WHERE u.email = $1 AND o.status = 'pending'", [email]);
  assert.equal(rows.length, 1);
  const bad = await fetch(base + '/checkout/9999', { method: 'POST', headers: { cookie } });
  assert.equal(bad.status, 404);
});
