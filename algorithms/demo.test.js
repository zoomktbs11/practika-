const test = require('node:test')
const assert = require('node:assert/strict')
process.env.DB_FILE = ':memory:'
const { db } = require('../database/db')
const { graph } = require('../database/graph')
const { sites } = require('../database/demo/layout')
const route = require('./dijkstra')

test('Повторный импорт не меняет учреждения и графы', () => {
  const counts = () =>
    ['buildings', 'floors', 'nodes', 'edges'].map(
      (t) => db.prepare('SELECT count(*) n FROM ' + t).get().n,
    )
  const before = counts()
  require('../database/demo/import')(db)
  assert.deepEqual(counts(), before)
  assert.deepEqual(db.prepare('pragma foreign_key_check').all(), [])
})
for (const site of sites)
  test(site.name, () => {
    const { id } = db
      .prepare('SELECT id FROM buildings WHERE name=?')
      .get(site.name)
    const data = graph(id)
    const points = new Map(data.nodes.map((n) => [n.id, n]))
    const entrance = data.nodes.find((n) => n.type === 'entrance')
    const rooms = data.nodes.filter((n) => n.type === 'room')
    const links = new Set()
    const transfers = []
    for (const e of data.edges) {
      const a = points.get(e.from_node_id),
        b = points.get(e.to_node_id)
      assert(e.weight > 0)
      links.add(a.id + '-' + b.id)
      links.add(b.id + '-' + a.id)
      if (a.floor_id === b.floor_id) assert(a.x === b.x || a.y === b.y)
      else {
        assert(['stairs', 'elevator'].includes(a.type))
        assert.equal(a.name, b.name)
        assert.equal(a.type, b.type)
        assert.equal(a.x, b.x)
        assert.equal(a.y, b.y)
        assert.equal(Math.abs(a.floor_number - b.floor_number), 1)
        transfers.push(e)
      }
    }
    assert.equal(transfers.length, 4 * (site.levels.length - 1))
    const [min, max] = {
      hospital: [25, 35],
      center: [20, 30],
      clinic: [30, 40],
    }[site.key]
    for (const i of site.levels.keys()) {
      const level = rooms.filter((n) => n.floor_number === i + 1)
      assert(level.length >= min && level.length <= max)
      for (const name of ['Санузел', 'Регистратура', 'Зона ожидания'])
        assert(level.some((n) => n.name === name))
    }
    const times = []
    for (const room of rooms) {
      const t = performance.now()
      const path = route(data, entrance.id, room.id)
      times.push(performance.now() - t)
      assert(path, room.room_number)
      const ids = path.flatMap((s) => s.points.map((p) => p.id))
      assert.equal(ids[0], entrance.id)
      assert.equal(ids.at(-1), room.id)
      for (let i = 1; i < ids.length; i++)
        assert(links.has(ids[i - 1] + '-' + ids[i]))
      assert.deepEqual(
        path.map((s) => s.number),
        Array.from({ length: room.floor_number }, (_, j) => j + 1),
      )
      for (const s of path.slice(0, -1))
        assert.equal(s.transition.to, s.number + 1)
    }
    // Исключаем каждую шахту целиком и проверяем путь между крайними этажами.
    for (const name of new Set(
      transfers.map((e) => points.get(e.from_node_id).name),
    )) {
      const edges = data.edges.filter(
        (e) =>
          !transfers.includes(e) || points.get(e.from_node_id).name !== name,
      )
      assert(route({ nodes: data.nodes, edges }, entrance.id, rooms.at(-1).id))
    }
    times.sort((a, b) => a - b)
    console.log(
      site.key,
      rooms.length,
      'avg ms',
      times.reduce((a, b) => a + b) / times.length,
      'p95',
      times[Math.floor(times.length * 0.95)],
    )
  })
