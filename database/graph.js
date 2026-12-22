const { db } = require('./db')
function graph(id) {
  const nodes = db
    .prepare(
      'SELECT n.*,f.floor_number,f.building_id,f.image_width,f.image_height FROM nodes n JOIN floors f ON n.floor_id=f.id WHERE f.building_id=?',
    )
    .all(id)
  const edges = db
    .prepare(
      'SELECT e.* FROM edges e JOIN nodes n ON n.id=e.from_node_id JOIN floors f ON f.id=n.floor_id WHERE f.building_id=?',
    )
    .all(id)
  return { nodes, edges }
}
function weight(a, b) {
  if (a.floor_id !== b.floor_id) return 0.6
  return Math.max(
    0.000001,
    Math.hypot((a.x - b.x) * a.image_width, (a.y - b.y) * a.image_height) /
      Math.max(a.image_width, a.image_height),
  )
}
function refresh(building) {
  const { nodes, edges } = graph(building)
  const points = new Map(nodes.map((n) => [n.id, n]))
  const update = db.prepare('UPDATE edges SET weight=? WHERE id=?')
  for (const e of edges)
    update.run(
      weight(points.get(e.from_node_id), points.get(e.to_node_id)),
      e.id,
    )
}
module.exports = { graph, weight, refresh }
