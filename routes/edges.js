const router = require('express').Router()
const { db } = require('../database/db')
const { weight } = require('../database/graph')
const { check } = require('./validate')
router.use(require('../middleware/auth'))
router.post('/', (req, res) => {
  const { from, to } = req.body || {}
  check(
    Number.isSafeInteger(from) && Number.isSafeInteger(to) && from !== to,
    'Выберите две разные точки',
  )
  const [a, b] = db
    .prepare(
      'SELECT n.*,f.building_id,f.image_width,f.image_height FROM nodes n JOIN floors f ON f.id=n.floor_id WHERE n.id IN (?,?) ORDER BY n.id',
    )
    .all(from, to)
  check(
    a && b && a.building_id === b.building_id,
    'Точки должны находиться в одном здании',
  )
  check(
    a.floor_id === b.floor_id ||
      (a.type === b.type && ['stairs', 'elevator'].includes(a.type)),
    'Между этажами соедините две лестницы или два лифта',
  )
  check(
    !db
      .prepare('SELECT id FROM edges WHERE from_node_id=? AND to_node_id=?')
      .get(a.id, b.id),
    'Связь уже существует',
  )
  res.json({
    id: db
      .prepare(
        'INSERT INTO edges(from_node_id,to_node_id,weight) VALUES(?,?,?)',
      )
      .run(a.id, b.id, weight(a, b)).lastInsertRowid,
  })
})
router.delete('/:id', (req, res) => {
  check(db.prepare('DELETE FROM edges WHERE id=?').run(req.params.id).changes)
  res.json({})
})
module.exports = router
