const express = require('express');
const crypto = require('crypto');
const { query } = require('../db');

const router = express.Router();

// Simula o gateway de pagamento: o "gateway" assina o corpo com HMAC-SHA256.
router.post('/webhooks/payment', async (req, res, next) => {
  try {
    const secret = process.env.WEBHOOK_SECRET || 'dev-webhook-secret';
    const expected = crypto.createHmac('sha256', secret).update(req.rawBody || '').digest();
    const got = Buffer.from(String(req.get('x-signature') || ''), 'hex');
    // timingSafeEqual lança erro se os tamanhos diferem
    if (got.length !== expected.length || !crypto.timingSafeEqual(got, expected)) {
      return res.status(401).json({ error: 'invalid signature' });
    }

    const orderId = Number(req.body && req.body.orderId);
    if (!Number.isInteger(orderId)) return res.status(400).json({ error: 'orderId required' });

    // Idempotente: só muda se ainda estiver pending
    const upd = await query("UPDATE orders SET status = 'paid' WHERE id = $1 AND status = 'pending'", [orderId]);
    if (upd.rowCount === 0) {
      const found = await query('SELECT 1 FROM orders WHERE id = $1', [orderId]);
      if (found.rowCount === 0) return res.status(404).json({ error: 'order not found' });
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
