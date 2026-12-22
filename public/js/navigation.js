const start = $('#start'),
  search = $('#search'),
  results = $('#results')
let segments = [],
  request = 0,
  destination,
  rooms = []
const normalize = (s) => s.trim().toLowerCase().replaceAll('ё', 'е')
function setup() {
  clearPath()
  destination = null
  search.value = ''
  const points = nodes.filter((n) => n.type !== 'corridor')
  points.sort(
    (a, b) =>
      Number(b.type === 'entrance') - Number(a.type === 'entrance') ||
      a.floor_number - b.floor_number,
  )
  start.replaceChildren(
    ...points.map(
      (n) => new Option(label(n) + ' · ' + n.floor_number + ' эт.', n.id),
    ),
  )
  rooms = points
    .filter((n) => n.type === 'room')
    .sort((a, b) =>
      a.room_number.localeCompare(b.room_number, 'ru', { numeric: true }),
    )
  search.disabled = !rooms.length
  search.placeholder = rooms.length ? 'Номер или название' : 'Нет кабинетов'
  $('#route button').disabled = !rooms.length
  describe()
  closeResults()
}
function clearPath() {
  request++
  segments = []
  $('#steps').replaceChildren()
  $('#rooms').hidden = false
}
function closeResults() {
  results.hidden = true
  search.setAttribute('aria-expanded', 'false')
}
function addRoom(parent, n) {
  const b = button(
    parent,
    '',
    () => choose(n),
    destination === n ? 'active' : '',
  )
  el(b, 'b', n.room_number)
  el(b, 'span', n.name)
  if (parent === results) el(b, 'small', n.floor_number + ' эт.')
}
function matches() {
  const q = normalize(search.value)
  return rooms
    .filter((n) => normalize(label(n)).includes(q))
    .sort(
      (a, b) =>
        Number(normalize(b.room_number) === q) -
        Number(normalize(a.room_number) === q),
    )
}
function suggest() {
  results.replaceChildren()
  const list = matches()
  for (const n of list) addRoom(results, n)
  if (!list.length)
    el(results, 'p', 'Ничего не найдено. Проверьте номер или название.')
  if (
    list.length === 1 &&
    normalize(list[0].room_number) === normalize(search.value)
  ) {
    destination = list[0]
    describe()
    showFloor(destination.floor_id)
    return closeResults()
  }
  results.hidden = false
  search.setAttribute('aria-expanded', 'true')
}
function describe() {
  $('#description').textContent = destination
    ? [destination.floor_number + ' этаж', destination.description]
        .filter(Boolean)
        .join(' · ')
    : ''
  $('#description').hidden = !destination
}
function choose(n) {
  clearPath()
  if (n.type === 'room') {
    destination = n
    search.value = label(n)
    describe()
    closeResults()
  } else start.value = n.id
  showFloor(n.floor_id)
}
function draw() {
  $('#choices').replaceChildren()
  for (const n of rooms.filter((n) => n.floor_id === floor.id))
    addRoom($('#choices'), n)
  if (!$('#choices').childElementCount)
    el($('#choices'), 'p', 'На этом этаже нет кабинетов.')
  for (const b of document.querySelectorAll('#steps button'))
    b.classList.toggle('active', Number(b.dataset.floor) === floor.id)
  const local = segments.filter((s) => s.floor_id === floor.id)
  if (segments.length) {
    if (local.length) frameRoute(local.flatMap((s) => s.points))
    else zoom(1)
  }
  for (const s of local) {
    if (s.points.length === 1) {
      const [cx, cy] = point(s.points[0])
      svg('circle', {
        cx,
        cy,
        r: 12,
        fill: 'none',
        stroke: '#125be4',
        'stroke-width': 3,
        'pointer-events': 'none',
      })
    }
    if (s.points.length > 1)
      for (const cls of ['halo', 'route'])
        svg('polyline', {
          points: s.points.map((p) => point(p).join(',')).join(' '),
          class: cls,
          pathLength: 1,
        })
  }
  for (const n of nodes.filter(
    (n) => n.floor_id === floor.id && n.type !== 'corridor',
  )) {
    const first = n.id == start.value,
      last = n === destination
    marker(
      n,
      (last ? 'Цель · ' : first ? 'Старт · ' : '') +
        (n.room_number ||
          (n.name.startsWith(types[n.type] + ' ') && n.name.length <= 10
            ? n.name
            : types[n.type])),
      last ? 'end' : first ? 'start' : n.type,
      choose,
    )
  }
}
search.onfocus = () => {
  search.select()
  if (!destination) suggest()
}
search.oninput = () => {
  clearPath()
  destination = null
  describe()
  showFloor(floor?.id)
  suggest()
}
search.onkeydown = (e) => {
  if (e.key === 'Escape') closeResults()
  if (e.key === 'ArrowDown' && !results.hidden) {
    e.preventDefault()
    results.querySelector('button')?.focus()
  }
}
results.onkeydown = (e) => {
  if (e.key === 'Escape') {
    search.focus()
    closeResults()
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const next =
      e.key === 'ArrowUp'
        ? e.target.previousElementSibling
        : e.target.nextElementSibling
    next?.focus()
  }
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.field') && !e.target.closest('#route button'))
    closeResults()
})
start.onchange = () => {
  closeResults()
  clearPath()
  showFloor(nodeById(start.value)?.floor_id)
}
$('#reset').onclick = () => {
  setup()
  zoom(1)
  showFloor(nodeById(start.value)?.floor_id)
}
$('#route').onsubmit = async (e) => {
  e.preventDefault()
  if (!destination) {
    const list = matches()
    if (!list.length)
      return notice('Кабинет не найден. Проверьте номер или название.')
    if (
      list.length > 1 &&
      list.filter((n) => normalize(n.room_number) === normalize(search.value))
        .length !== 1
    ) {
      search.focus()
      suggest()
      return notice('Выберите один из найденных кабинетов.')
    }
    choose(list[0])
  }
  closeResults()
  clearPath()
  showFloor(floor?.id)
  const token = request
  const path = await api(
    'buildings/' +
      building.value +
      '/route?start=' +
      start.value +
      '&end=' +
      destination.id,
  )
  if (token !== request) return
  segments = path
  $('#rooms').hidden = true
  const steps = $('#steps')
  el(steps, 'h2', 'Как пройти')
  if (start.value == destination.id) el(steps, 'p', 'Вы уже у цели.')
  else
    for (const s of segments) {
      const t = s.transition
      const text = t
        ? (t.to > s.number ? 'Поднимитесь' : 'Спуститесь') +
          (t.type === 'stairs' ? ' по лестнице' : ' на лифте') +
          (t.name.startsWith(types[t.type] + ' ')
            ? t.name.slice(types[t.type].length)
            : t.name !== types[t.type]
              ? ' «' + t.name + '»'
              : '') +
          ' на этаж ' +
          t.to +
          '.'
        : 'Следуйте до пункта «' + label(destination) + '».'
      const b = button(steps, '', () => {
        showFloor(s.floor_id)
        if (matchMedia('(max-width:980px)').matches)
          $('.canvas').scrollIntoView({ block: 'start' })
      })
      b.dataset.floor = s.floor_id
      el(b, 'b', s.number + ' этаж')
      el(b, 'span', text)
    }
  showFloor(segments[0].floor_id)
  if (matchMedia('(max-width:980px)').matches)
    $('.canvas').scrollIntoView({ block: 'start' })
}
init()
