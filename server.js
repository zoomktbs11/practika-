const express = require('express')
const app = express()
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff')
  res.set('Cache-Control', 'no-store')
  next()
})
app.use(express.json())
app.use(
  require('express-session')({
    name: 'medway.sid',
    secret:
      process.env.SESSION_SECRET ||
      require('node:crypto').randomBytes(32).toString('hex'),
    saveUninitialized: false,
    resave: false,
    cookie: { httpOnly: true, sameSite: 'strict', maxAge: 28800000 },
  }),
)
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.get('X-MedWay') !== '1')
    return res.status(403).json({ error: 'Недопустимый запрос' })
  next()
})
app.use('/api', require('./routes/auth'))
app.use(['/admin.html', '/editor.html'], (req, res, next) =>
  req.session.admin ? next() : res.redirect('/login.html'),
)
app.use('/api', require('./routes/nodes'))
app.use('/api/edges', require('./routes/edges'))
app.use('/api', require('./routes/navigation'))
app.use('/api', require('./routes/buildings'))
app.use('/api/floors', require('./routes/floors'))
app.use((err, req, res, next) => {
  if (err.status === 422) return res.status(422).json({ error: err.message })
  if (err.code === 'ERR_SQLITE_ERROR' && err.message.includes('constraint'))
    return res
      .status(409)
      .json({ error: 'Проверьте уникальность записи и связанные данные' })
  next(err)
})
app.use(express.static(__dirname + '/public'))
app.use((err, req, res, next) => {
  if (err.status === 413)
    return res.status(413).json({ error: 'Файл или запрос слишком большой' })
  if (!err.status) console.error(err)
  res.status(err.status || 500).json({
    error: err.status === 400 ? 'Проверьте данные запроса' : 'Ошибка сервера',
  })
})
const port = process.env.PORT || 3001
app.listen(port, 'localhost', () => console.log('http://localhost:' + port))
