const router = require('express').Router()
const { db } = require('../database/db')
const admin = require('../middleware/auth')
const { field, check } = require('./validate')
router.get('/buildings', (req, res) =>
  res.json(db.prepare('SELECT * FROM buildings ORDER BY name').all()),
)
router.get('/buildings/:id/floors', (req, res) =>
  res.json(
    db
      .prepare(
        'SELECT id,building_id,floor_number,name,image_width,image_height FROM floors WHERE building_id=? ORDER BY floor_number',
      )
      .all(req.params.id),
  ),
)
router.post('/buildings', admin, (req, res) => {
  const { id, name, address, description } = req.body || {}
  const args = [
    field(name),
    field(address, 200, false),
    field(description, 1000, false),
  ]
  if (id) {
    check(
      db
        .prepare(
          'UPDATE buildings SET name=?,address=?,description=? WHERE id=?',
        )
        .run(...args, field(id, 12)).changes,
    )
    return res.json({ id })
  }
  res.json({
    id: db
      .prepare('INSERT INTO buildings(name,address,description) VALUES(?,?,?)')
      .run(...args).lastInsertRowid,
  })
})
for (const table of ['buildings', 'floors']) {
  router.delete('/' + table + '/:id', admin, (req, res) => {
    check(
      db.prepare('DELETE FROM ' + table + ' WHERE id=?').run(req.params.id)
        .changes,
      'Запись не найдена',
    )
    res.json({})
  })
}
module.exports = router
