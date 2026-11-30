const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../db');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// regenerate evita session fixation: novo id de sessão ao autenticar
const startSession = (req, userId, cb) =>
  req.session.regenerate((err) => {
    if (err) return cb(err);
    req.session.userId = userId;
    req.session.save(cb);
  });

router.get('/register', (_req, res) => res.render('register', { error: null }));

router.post('/register', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!EMAIL_RE.test(email)) return res.status(400).render('register', { error: 'E-mail inválido' });
    if (password.length < 8) return res.status(400).render('register', { error: 'A senha deve ter pelo menos 8 caracteres' });

    const hash = await bcrypt.hash(password, 10);
    let user;
    try {
      user = (await query('INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id', [email, hash])).rows[0];
    } catch (e) {
      if (e.code === '23505') return res.status(400).render('register', { error: 'E-mail já cadastrado' });
      throw e;
    }
    startSession(req, user.id, (err) => (err ? next(err) : res.redirect('/')));
  } catch (e) { next(e); }
});

router.get('/login', (_req, res) => res.render('login', { error: null }));

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = (await query('SELECT id, password_hash FROM users WHERE email = $1', [email])).rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).render('login', { error: 'Credenciais inválidas' });
    }
    startSession(req, user.id, (err) => (err ? next(err) : res.redirect('/')));
  } catch (e) { next(e); }
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => (err ? next(err) : res.redirect('/')));
});

module.exports = router;
