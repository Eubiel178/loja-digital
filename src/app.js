const express = require('express');
const session = require('express-session');
const path = require('path');

function createApp() {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));
  // rawBody é necessário para validar a assinatura HMAC do webhook
  app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }));
  app.use(express.urlencoded({ extended: false }));
  // ponytail: MemoryStore (perde sessões ao reiniciar); trocar por connect-pg-simple em produção
  app.use(session({
    secret: process.env.SESSION_SECRET || 'dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' },
  }));
  app.use((req, res, next) => { res.locals.userId = req.session.userId || null; next(); });

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.use('/app', express.static(path.join(__dirname, '..', 'public')));
  app.use('/docs', express.static(path.join(__dirname, '..', 'swagger')));
  app.use('/api', require('./routes/api'));
  app.use(require('./routes/auth'));
  app.use(require('./routes/shop'));
  app.use(require('./routes/webhook'));

  app.use((err, _req, res, _next) => { console.error(err); res.status(500).send('Erro interno'); });
  return app;
}
module.exports = { createApp };
