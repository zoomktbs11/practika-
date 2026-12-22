const mode = $('#mode'),
  form = $('#properties')
let selected,
  moving = false,
  shown
function reset() {
  selected = null
  moving = false
  form.hidden = true
  $('#help').textContent =
    mode.value === 'connect'
      ? 'Выберите первую точку. Для перехода можно сменить этаж.'
      : mode.value === 'edit'
        ? 'Выберите точку для изменения или линию для удаления связи.'
        : 'Нажмите на схему в месте размещения точки.'
}
function setup() {
  reset()
  $('#test').href = '/?building=' + building.value
}
mode.onchange = () => {
  reset()
  showFloor(floor?.id)
}
async function save(path, data) {
  const id = floor.id
  await api(path, 'POST', data)
  await loadMap(id)
}
async function remove(path, message) {
  if (!confirm(message)) return
  await api(path, 'DELETE')
  await loadMap(floor.id)
}
function properties(n) {
  selected = n
  moving = false
  form.hidden = false
  $('#type').textContent = types[n.type]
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
    const end = nodeById(other)
    button(
      $('#connections'),
      'Разорвать связь · ' + label(end) + ' (' + end.floor_number + ' эт.)',
      () => remove('edges/' + e.id, 'Удалить связь?'),
    )
  }
  $('#help').textContent = 'Проверьте свойства и сохраните точку.'
  showFloor(floor.id)
}
function choose(n) {
  if (mode.value !== 'connect') {
    mode.value = 'edit'
    return properties(n)
  }
  if (!selected) {
    selected = n
    $('#help').textContent =
      'Выбрано — ' +
      label(n) +
      ' (' +
      n.floor_number +
      ' эт.). Укажите вторую точку.'
    showFloor(floor.id)
  } else save('edges', { from: selected.id, to: n.id })
}
map.onclick = (e) => {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    map.getScreenCTM().inverse(),
  )
  const coords = { x: p.x / 1000, y: p.y / height }
  if (moving) return properties({ ...selected, ...values(form), ...coords })
  const type = mode.value
  if (!types[type]) {
    reset()
    showFloor(floor.id)
    return
  }
  const n = {
    ...coords,
    type,
    floor_id: floor.id,
    name: type === 'room' ? '' : types[type],
  }
  if (type === 'corridor') return save('nodes', n)
  properties(n)
  form.elements[type === 'room' ? 'room_number' : 'name'].focus()
}
form.onsubmit = async (e) => {
  e.preventDefault()
  await save('nodes', { ...selected, ...values(form) })
  mode.value = 'edit'
  reset()
}
$('#move').onclick = () => {
  moving = true
  $('#help').textContent = 'Нажмите на новое место на схеме и сохраните точку.'
}
$('#delete').onclick = () =>
  remove('nodes/' + selected.id, 'Удалить точку и все её связи?')
function draw() {
  if (shown !== floor.id && mode.value !== 'connect') reset()
  shown = floor.id
  const points = nodes.filter((n) => n.floor_id === floor.id)
  if (selected?.floor_id === floor.id && mode.value !== 'connect') {
    const index = points.findIndex((n) => n.id === selected.id)
    if (index < 0) points.push(selected)
    else points[index] = selected
  }
  for (const e of edges) {
    const a = points.find((n) => n.id === e.from_node_id),
      b = points.find((n) => n.id === e.to_node_id)
    if (a && b)
      line(a, b, 'edge').onclick = (event) => {
        event.stopPropagation()
        if (mode.value === 'edit') remove('edges/' + e.id, 'Удалить связь?')
      }
  }
  for (const n of points) {
    const text = n.type === 'corridor' ? '' : n.room_number || types[n.type]
    marker(n, text, n === selected ? 'selected' : n.type, choose)
  }
}
init()
