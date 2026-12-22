const start = $('#start'),
  end = $('#end'),
  search = $('#search')
let segments = [],
  request = 0
function option(n) {
  return new Option(label(n) + ' · ' + n.floor_number + ' эт.', n.id)
}
function setup() {
  clearPath()
  search.value = ''
  const points = nodes.filter((n) => n.type !== 'corridor')
  points.sort(
    (a, b) =>
      Number(b.type === 'entrance') - Number(a.type === 'entrance') ||
      a.floor_number - b.floor_number,
  )
  start.replaceChildren(...points.map(option))
  filter()
}
function clearPath() {
  request++
  segments = []
  $('#steps').replaceChildren()
  $('#reset').hidden = true
}
function filter() {
  const normalize = (s) => s.trim().toLowerCase().replaceAll('ё', 'е')
  const q = normalize(search.value)
  const rooms = nodes.filter(
    (n) => n.type === 'room' && normalize(label(n)).includes(q),
  )
  rooms.sort(
    (a, b) =>
      Number(b.room_number === q) - Number(a.room_number === q) ||
      a.room_number.localeCompare(b.room_number, 'ru', { numeric: true }),
  )
  end.replaceChildren(...rooms.map(option))
  if (!rooms.length) end.add(new Option('Кабинеты не найдены', ''))
  describe()
}
function describe() {
  const n = nodeById(end.value)
  $('#description').textContent = n?.description || ''
  $('#description').hidden = !n?.description
}
function choose(n) {
  clearPath()
  if (n.type === 'room') {
    search.value = ''
    filter()
    end.value = n.id
    describe()
  } else start.value = n.id
  showFloor(n.floor_id)
}
function draw() {
  for (const s of segments.filter((s) => s.floor_id === floor.id)) {
    if (s.points.length > 1)
      svg('polyline', {
        points: s.points.map((p) => point(p).join(',')).join(' '),
        class: 'route',
      })
  }
  for (const n of nodes.filter(
    (n) => n.floor_id === floor.id && n.type !== 'corridor',
  )) {
    const first = n.id == start.value,
      last = n.id == end.value
    const text = n.room_number || types[n.type]
    marker(
      n,
      (last ? 'Цель · ' : first ? 'Старт · ' : '') + text,
      last ? 'end' : first ? 'start' : n.type,
      choose,
    )
  }
}
search.oninput = () => {
  clearPath()
  filter()
  showFloor(nodeById(end.value)?.floor_id || floor?.id)
}
end.onchange = () => {
  clearPath()
  describe()
  showFloor(nodeById(end.value)?.floor_id)
}
start.onchange = () => {
  clearPath()
  showFloor(nodeById(start.value)?.floor_id)
}
$('#reset').onclick = () => {
  clearPath()
  showFloor(floor.id)
}
$('#route').onsubmit = async (e) => {
  e.preventDefault()
  clearPath()
  showFloor(floor?.id)
  const token = request
  const path = await api(
    'buildings/' +
      building.value +
      '/route?start=' +
      start.value +
      '&end=' +
      end.value,
  )
  if (token !== request) return
  segments = path
  $('#reset').hidden = false
  const steps = $('#steps')
  el(steps, 'h2', 'Как пройти')
  if (start.value === end.value) el(steps, 'p', 'Вы уже у цели.')
  else
    for (const s of segments) {
      const t = s.transition
      const direction = t?.to > s.number ? 'Поднимитесь' : 'Спуститесь'
      const text = t
        ? direction +
          (t.type === 'stairs' ? ' по лестнице' : ' на лифте') +
          ' на этаж ' +
          t.to +
          '.'
        : 'Следуйте до пункта «' + label(nodeById(end.value)) + '».'
      button(steps, 'Этаж ' + s.number + ' · Пройдите по линии. ' + text, () =>
        showFloor(s.floor_id),
      )
    }
  showFloor(segments[0].floor_id)
}
init()
