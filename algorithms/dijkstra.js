function dijkstra({ nodes, edges }, start, end) {
  const points = new Map(nodes.map((n) => [n.id, n]))
  if (!points.has(start) || !points.has(end)) return null
  const adjacent = new Map(nodes.map((n) => [n.id, []]))
  for (const { from_node_id: a, to_node_id: b, weight } of edges) {
    adjacent.get(a).push({ id: b, weight })
    adjacent.get(b).push({ id: a, weight })
  }
  const remaining = new Set(points.keys())
  const distances = new Map([[start, 0]])
  const previous = new Map()
  while (remaining.size) {
    let current,
      minimum = Infinity
    for (const id of remaining) {
      if (distances.get(id) < minimum) {
        current = id
        minimum = distances.get(id)
      }
    }
    if (current === undefined) return null
    if (current === end) break
    remaining.delete(current)
    if (current !== start && points.get(current).type === 'room') continue
    for (const { id, weight } of adjacent.get(current)) {
      const candidate = minimum + weight
      if (remaining.has(id) && candidate < (distances.get(id) ?? Infinity)) {
        distances.set(id, candidate)
        previous.set(id, current)
      }
    }
  }
  const path = []
  for (let id = end; id !== undefined; id = previous.get(id))
    path.push(points.get(id))
  path.reverse()
  // Один этаж может встречаться несколько раз. Не соединяем раздельные участки.
  const segments = []
  for (const n of path) {
    const last = segments.at(-1)
    if (!last || last.floor_id !== n.floor_id) {
      if (last)
        last.transition = {
          type: n.type,
          to: n.floor_number,
          name: last.points.at(-1).name,
        }
      segments.push({
        floor_id: n.floor_id,
        number: n.floor_number,
        points: [],
      })
    }
    segments.at(-1).points.push({ id: n.id, x: n.x, y: n.y, name: n.name })
  }
  return segments
}
module.exports = dijkstra
