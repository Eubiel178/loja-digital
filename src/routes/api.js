const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../db');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// regenerate evita session fixation: novo id de sessão ao autenticar
const startSession = (req, userId) =>
  new Promise((resolve, reject) =>
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      req.session.save((e) => (e ? reject(e) : resolve()));
    }));

// como requireAuth de ../auth, mas responde 401 JSON em vez de redirect
const requireApiAuth = (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Não autenticado' });
  next();
};

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const isId = (v) => /^\d+$/.test(String(v));

router.post('/auth/register', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'E-mail inválido' });
  if (password.length < 8) return res.status(400).json({ error: 'A senha deve ter pelo menos 8 caracteres' });

  const hash = await bcrypt.hash(password, 10);
  let user;
  try {
    user = (await query('INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email', [email, hash])).rows[0];
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'E-mail já cadastrado' });
    throw e;
  }
  await startSession(req, user.id);
  res.status(201).json({ id: user.id, email: user.email });
}));

router.post('/auth/login', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = (await query('SELECT id, email, password_hash FROM users WHERE email = $1', [email])).rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }
  await startSession(req, user.id);
  res.json({ id: user.id, email: user.email });
}));

router.post('/auth/logout', (req, res, next) => {
  req.session.destroy((err) => (err ? next(err) : res.status(204).end()));
});

router.get('/auth/me', requireApiAuth, wrap(async (req, res) => {
  const user = (await query('SELECT id, email FROM users WHERE id = $1', [req.session.userId])).rows[0];
  if (!user) return res.status(401).json({ error: 'Não autenticado' });
  res.json(user);
}));

router.get('/products', wrap(async (_req, res) => {
  const { rows } = await query('SELECT id, name, description, price_cents AS "priceCents" FROM products ORDER BY id');
  res.json(rows);
}));

router.post('/orders', requireApiAuth, wrap(async (req, res) => {
  const { productId } = req.body;
  if (!isId(productId)) return res.status(400).json({ error: 'productId inválido' });
  const product = (await query('SELECT id FROM products WHERE id = $1', [Number(productId)])).rows[0];
  if (!product) return res.status(404).json({ error: 'Produto não encontrado' });
  const order = (await query(
    "INSERT INTO orders (user_id, product_id, status) VALUES ($1, $2, 'pending') RETURNING id, product_id AS \"productId\", status",
    [req.session.userId, product.id])).rows[0];
  res.status(201).json(order);
}));

router.get('/orders', requireApiAuth, wrap(async (req, res) => {
  const { rows } = await query(
    `SELECT o.id, o.product_id AS "productId", p.name AS "productName", p.price_cents AS "priceCents",
            o.status, o.created_at AS "createdAt"
     FROM orders o JOIN products p ON p.id = o.product_id
     WHERE o.user_id = $1 ORDER BY o.id DESC`, [req.session.userId]);
  res.json(rows);
}));

router.post('/orders/:id/simulate-payment', requireApiAuth, wrap(async (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.status(403).json({ error: 'Indisponível em produção' });
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Pedido não encontrado' });
  const id = Number(req.params.id);
  const own = (await query('SELECT id FROM orders WHERE id = $1 AND user_id = $2', [id, req.session.userId])).rows[0];
  if (!own) return res.status(404).json({ error: 'Pedido não encontrado' });
  await query("UPDATE orders SET status = 'paid' WHERE id = $1 AND status = 'pending'", [id]);
  res.json({ id, status: 'paid' });
}));

// JSON de erro para qualquer falha inesperada nas rotas /api
router.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno' });
});

module.exports = router;
