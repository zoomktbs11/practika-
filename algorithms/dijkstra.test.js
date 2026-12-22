const test = require('node:test')
const assert = require('node:assert/strict')
const route = require('./dijkstra')
const nodes = [1, 2, 3, 4, 5, 6].map((id) => ({
  id,
  floor_id: id <= 3 ? 1 : 2,
  floor_number: id <= 3 ? 1 : 2,
  type: id === 3 || id === 4 ? 'stairs' : 'corridor',
}))
const edges = [
  [1, 3, 9],
  [1, 2, 1],
  [2, 3, 1],
  [3, 4, 0.6],
  [4, 5, 1],
].map(([from_node_id, to_node_id, weight]) => ({
  from_node_id,
  to_node_id,
  weight,
}))
const graph = { nodes, edges }
test('Короткий путь через промежуточную точку', () =>
  assert.deepEqual(
    route(graph, 1, 3)[0].points.map((n) => n.id),
    [1, 2, 3],
  ))
test('Обратный переход между этажами', () => {
  const path = route(graph, 5, 1)
  assert.deepEqual(
    path.map((p) => p.number),
    [2, 1],
  )
  assert.equal(path[0].transition.type, 'stairs')
  assert.deepEqual(
    path.flatMap((p) => p.points.map((n) => n.id)),
    [5, 4, 3, 2, 1],
  )
})
test('Изолированная точка', () => assert.equal(route(graph, 1, 6), null))
test('Кабинет не используется как проход', () =>
  assert.deepEqual(
    route(
      {
        ...graph,
        nodes: nodes.map((n) => (n.id === 2 ? { ...n, type: 'room' } : n)),
      },
      1,
      3,
    )[0].points.map((n) => n.id),
    [1, 3],
  ))
