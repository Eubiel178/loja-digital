// Middleware compartilhado: exige usuário logado (req.session.userId).
function requireAuth(req, res, next) {
  if (!req.session.userId) return res.redirect('/login');
  next();
}
module.exports = { requireAuth };
