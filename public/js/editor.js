const form = $('#properties')
let mode = 'edit',
  selected,
  moving = false,
  shown
const instructions = {
  edit: 'Выберите точку, чтобы изменить её. Нажмите на линию, чтобы удалить связь.',
  connect: 'Шаг 1 из 2. Нажмите на первую точку пути.',
  room: 'Нажмите у двери кабинета, затем укажите его номер и название.',
  corridor:
    'Отметьте поворот или развилку. Точка сохранится сразу. Затем выберите «Соединить».',
  entrance:
    'Укажите место входа на плане. Отсюда посетители смогут начинать маршрут.',
  stairs:
    'Нажмите у лестницы. Добавьте её на другом этаже и соедините обе точки.',
  elevator:
    'Нажмите у лифта. Для перехода соедините его с лифтом на другом этаже.',
}
for (const [key, name] of Object.entries({
  edit: 'Выбрать',
  connect: 'Соединить',
  room: 'Кабинет',
  corridor: 'Точка пути',
  entrance: 'Вход',
  stairs: 'Лестница',
  elevator: 'Лифт',
})) {
  const b = button(
    ['edit', 'connect'].includes(key) ? $('#actions') : $('#add'),
    name,
    () => changeMode(key),
  )
  b.dataset.mode = key
}
function reset() {
  selected = null
  moving = false
  form.hidden = true
  $('#tools').hidden = false
  for (const b of document.querySelectorAll('[data-mode]'))
    b.setAttribute('aria-pressed', String(b.dataset.mode === mode))
  map.classList.toggle('placing', !!types[mode])
  $('#help').textContent = instructions[mode]
}
function changeMode(key) {
  mode = key
  reset()
  showFloor(floor?.id)
}
function setup() {
  reset()
  $('#test').href = '/?building=' + building.value
}
$('#cancel').onclick = () => changeMode('edit')
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]'))
    changeMode('edit')
})
async function save(path, data) {
  const id = floor.id
  await api(path, 'POST', data)
  if (path === 'nodes' && mode !== 'corridor') mode = 'edit'
  await loadMap(id)
  notice(
    path === 'edges'
      ? 'Точки соединены'
      : data.id
        ? 'Изменения сохранены'
        : 'Точка добавлена',
    true,
  )
}
async function remove(path, message) {
  if (!(await confirmAction(message))) return
  await api(path, 'DELETE')
  mode = 'edit'
  await loadMap(floor.id)
  notice(path.startsWith('nodes') ? 'Точка удалена' : 'Связь удалена', true)
}
function properties(n) {
  selected = n
  moving = false
  form.hidden = false
  $('#tools').hidden = true
  $('#type').textContent = n.type === 'corridor' ? 'Точка пути' : types[n.type]
  $('#number').hidden = n.type !== 'room'
  form.elements.room_number.required = n.type === 'room'
  for (const k of ['name', 'description', 'room_number'])
    form.elements[k].value = n[k] || ''
  $('#move').hidden = $('#delete').hidden = !n.id
  $('#connections').replaceChildren()
  for (const e of edges) {
    const other =
      e.from_node_id === n.id
        ? e.to_node_id
        : e.to_node_id === n.id
          ? e.from_node_id
          : null
    if (!other) continue
    if (!$('#connections').childElementCount)
      el($('#connections'), 'h2', 'Связи')
    const end = nodeById(other)
    button(
      $('#connections'),
      'Разорвать · ' + label(end) + ' (' + end.floor_number + ' эт.)',
      () =>
        remove(
          'edges/' + e.id,
          'Разорвать связь с точкой «' + label(end) + '»?',
        ),
    )
  }
  $('#help').textContent = n.id
    ? 'Точка выделена на схеме.'
    : 'Заполните свойства новой точки.'
  showFloor(floor.id)
}
function choose(n) {
  if (mode !== 'connect') {
    mode = 'edit'
    map.classList.remove('placing')
    return properties(n)
  }
  if (!selected) {
    selected = n
    const hint = ['stairs', 'elevator'].includes(n.type)
      ? ' Для перехода смените этаж и выберите точку того же типа.'
      : ''
    $('#help').textContent =
      'Шаг 2 из 2. От «' +
      label(n) +
      '» (' +
      n.floor_number +
      ' эт.) выберите вторую точку.' +
      hint
    showFloor(floor.id)
  } else if (n.id === selected.id) changeMode('connect')
  else save('edges', { from: selected.id, to: n.id })
}
map.onclick = (e) => {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    map.getScreenCTM().inverse(),
  )
  const coords = { x: p.x / 1000, y: p.y / height }
  if (moving) return properties({ ...selected, ...values(form), ...coords })
  if (!form.hidden) return notice('Сохраните изменения или нажмите «Отмена».')
  if (!types[mode]) {
    if (selected) changeMode(mode)
    else
      notice(
        mode === 'connect'
          ? 'Нажмите на одну из отмеченных точек.'
          : 'Для размещения выберите тип точки на панели.',
      )
    return
  }
  const n = {
    ...coords,
    type: mode,
    floor_id: floor.id,
    name: mode === 'room' ? '' : types[mode],
  }
  if (mode === 'corridor') return save('nodes', n)
  properties(n)
  form.elements[mode === 'room' ? 'room_number' : 'name'].focus()
}
form.onsubmit = async (e) => {
  e.preventDefault()
  await save('nodes', { ...selected, ...values(form) })
}
$('#move').onclick = () => {
  moving = true
  map.classList.add('placing')
  $('#help').textContent = 'Нажмите на новое место на схеме и сохраните точку.'
  if (matchMedia('(max-width:980px)').matches) $('.canvas').scrollIntoView()
}
$('#delete').onclick = () =>
  remove('nodes/' + selected.id, 'Удалить точку и все её связи?')
function draw() {
  if (shown !== floor.id && mode !== 'connect') reset()
  shown = floor.id
  map.classList.toggle('placing', !!types[mode] || moving)
  const points = nodes.filter((n) => n.floor_id === floor.id)
  if (selected?.floor_id === floor.id && mode !== 'connect') {
    const index = points.findIndex((n) => n.id === selected.id)
    if (index < 0) points.push(selected)
    else points[index] = selected
  }
  for (const e of edges) {
    const a = points.find((n) => n.id === e.from_node_id),
      b = points.find((n) => n.id === e.to_node_id)
    if (a && b) {
      const edge = line(a, b, 'edge')
      if (selected && (selected.id === a.id || selected.id === b.id))
        edge.classList.add('linked')
      if (mode === 'edit' && !moving)
        edge.onclick = (event) => {
          event.stopPropagation()
          remove(
            'edges/' + e.id,
            'Удалить связь между «' + label(a) + '» и «' + label(b) + '»?',
          )
        }
      else edge.style.pointerEvents = 'none'
    }
  }
  for (const n of points) {
    const text = n.type === 'corridor' ? '' : n.room_number || types[n.type]
    marker(n, text, n === selected ? 'selected' : n.type, choose)
  }
}
init()
