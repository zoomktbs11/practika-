module.exports = function admin(req, res, next) {
  if (!req.session.admin)
    return res.status(401).json({ error: 'Войдите как администратор' })
  next()
}
