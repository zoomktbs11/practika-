const router = require('express').Router()
const { graph } = require('../database/graph')
const dijkstra = require('../algorithms/dijkstra')
const { check } = require('./validate')
router.get('/buildings/:id/route', (req, res) => {
  const data = graph(req.params.id)
  const start = Number(req.query.start),
    end = Number(req.query.end)
  check(
    data.nodes.some((n) => n.id === start && n.type !== 'corridor') &&
      data.nodes.some((n) => n.id === end && n.type === 'room'),
    'Выберите начальную точку и кабинет',
  )
  const path = dijkstra(data, start, end)
  check(
    path,
    'Доступного пути нет. Выберите другую начальную точку или обратитесь в регистратуру.',
  )
  res.json(path)
})
module.exports = router
