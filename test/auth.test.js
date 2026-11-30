const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');
const db = require('../src/db');

let server, base;
const email = `user${Date.now()}@teste.com`;
const password = 'senha-segura-123';

const post = (path, body) => fetch(base + path, {
  method: 'POST',
  redirect: 'manual',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(body),
});

before(async () => {
  await db.init();
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await db.pool.end();
});

test('registro e login OK', async () => {
  const reg = await post('/register', { email, password });
  assert.strictEqual(reg.status, 302);
  assert.strictEqual(reg.headers.get('location'), '/');

  const login = await post('/login', { email, password });
  assert.strictEqual(login.status, 302);
  assert.strictEqual(login.headers.get('location'), '/');
  assert.ok(login.headers.get('set-cookie'));
});

test('login com senha errada', async () => {
  const res = await post('/login', { email, password: 'senha-errada-123' });
  assert.strictEqual(res.status, 401);
  assert.match(await res.text(), /Credenciais inválidas/);
});
