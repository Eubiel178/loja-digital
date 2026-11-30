const express = require('express');
const db = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();
const brl = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await db.query('SELECT id, name, description, price_cents FROM products ORDER BY id');
    res.render('products', { products: rows.map((p) => ({ ...p, price: brl(p.price_cents) })) });
  } catch (e) { next(e); }
});

router.post('/checkout/:productId', requireAuth, async (req, res, next) => {
  try {
    if (!/^\d+$/.test(req.params.productId)) return res.status(404).send('Produto não encontrado');
    const id = Number(req.params.productId);
    const { rows } = await db.query('SELECT id FROM products WHERE id = $1', [id]);
    if (!rows.length) return res.status(404).send('Produto não encontrado');
    await db.query("INSERT INTO orders (user_id, product_id, status) VALUES ($1, $2, 'pending')", [req.session.userId, id]);
    res.redirect('/orders');
  } catch (e) { next(e); }
});

router.get('/orders', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT o.id, o.status, p.name FROM orders o JOIN products p ON p.id = o.product_id
       WHERE o.user_id = $1 ORDER BY o.id DESC`, [req.session.userId]);
    res.render('orders', { orders: rows });
  } catch (e) { next(e); }
});

module.exports = router;
