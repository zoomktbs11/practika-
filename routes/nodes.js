const router = require('express').Router()
const { graph, refresh } = require('../database/graph')
const { db, transaction } = require('../database/db')
const { check, field } = require('./validate')
const admin = require('../middleware/auth')
router.get('/buildings/:id/map', (req, res) => {
  const data = graph(req.params.id)
  if (!req.session.admin) {
    data.nodes = data.nodes.filter((n) => n.type !== 'corridor')
    data.edges = []
  }
  res.json(data)
})
router.post('/nodes', admin, (req, res) => {
  const {
    id,
    floor_id,
    type,
    x,
    y,
    room_number = '',
    name,
    description = '',
  } = req.body || {}
  check(
    Number.isSafeInteger(floor_id) &&
      ['room', 'corridor', 'stairs', 'elevator', 'entrance'].includes(type),
  )
  const floor = db
    .prepare('SELECT building_id,image_width FROM floors WHERE id=?')
    .get(floor_id)
  check(floor?.image_width, 'Сначала загрузите схему этажа')
  check(
    [x, y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1),
    'Точка должна быть внутри схемы',
  )
  const args = [
    x,
    y,
    type === 'room' ? field(room_number, 20) : '',
    field(name),
    field(description, 500, false),
  ]
  if (id !== undefined) {
    check(Number.isSafeInteger(id))
    transaction(() => {
      check(
        db
          .prepare(
            'UPDATE nodes SET x=?,y=?,room_number=?,name=?,description=? WHERE id=? AND floor_id=? AND type=?',
          )
          .run(...args, id, floor_id, type).changes,
        'Точка не найдена или изменён её тип',
      )
      refresh(floor.building_id)
    })
    return res.json({ id })
  }
  res.json({
    id: db
      .prepare(
        'INSERT INTO nodes(x,y,room_number,name,description,floor_id,type) VALUES(?,?,?,?,?,?,?)',
      )
      .run(...args, floor_id, type).lastInsertRowid,
  })
})
router.delete('/nodes/:id', admin, (req, res) => {
  check(db.prepare('DELETE FROM nodes WHERE id=?').run(req.params.id).changes)
  res.json({})
})
module.exports = router
