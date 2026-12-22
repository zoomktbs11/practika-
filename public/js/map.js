const types = {
  room: 'Кабинет',
  entrance: 'Вход',
  corridor: 'Поворот',
  stairs: 'Лестница',
  elevator: 'Лифт',
}
const params = new URLSearchParams(location.search)
const map = $('#map')
const building = $('#building')
let floors = [],
  nodes = [],
  edges = [],
  floor,
  scale = 1,
  height = 600
const nodeById = (id) => nodes.find((n) => n.id === Number(id))
const label = (n) => [n.room_number, n.name].filter(Boolean).join(' · ')
const point = (n) => [n.x * 1000, n.y * height]
function svg(tag, attrs, parent = map) {
  const e = document.createElementNS(map.namespaceURI, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
  parent.append(e)
  return e
}
function line(a, b, cls) {
  const [x1, y1] = point(a),
    [x2, y2] = point(b)
  return svg('line', { x1, y1, x2, y2, class: cls })
}
function marker(n, text, cls, click) {
  const [x, y] = point(n)
  const g = svg('g', {
    transform: 'translate(' + x + ' ' + y + ')',
    class: 'pin ' + cls,
  })
  svg('title', {}, g).textContent = label(n)
  svg('circle', { r: 20, style: 'fill:transparent;stroke:none' }, g)
  if (text) {
    const width = Math.max(48, text.length * 11 + 16)
    const dx = Math.min(1000 - width / 2, Math.max(width / 2, x)) - x
    const dy = y < 28 ? 18 : -18
    svg('rect', { x: dx - width / 2, y: dy - 14, width, height: 28, rx: 6 }, g)
    svg('text', { x: dx, y: dy + 6, 'text-anchor': 'middle' }, g).textContent =
      text
  }
  svg('circle', { r: text ? 6 : 9 }, g)
  g.setAttribute('tabindex', '0')
  g.setAttribute('role', 'button')
  g.setAttribute('aria-label', label(n))
  g.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      click(n)
    }
  }
  g.onclick = (e) => {
    e.stopPropagation()
    click(n)
  }
  return g
}
function zoom(value) {
  scale = Math.min(5, Math.max(1, value))
  $('#fit').textContent = Math.round(scale * 100) + '%'
  $('#minus').disabled = scale === 1
  $('#plus').disabled = scale === 5
  map.style.width = scale * 100 + '%'
}
$('#plus').onclick = () => zoom(scale + 0.5)
$('#minus').onclick = () => zoom(scale - 0.5)
$('#fit').onclick = () => zoom(1)
function showFloor(id) {
  const before = floor?.id
  floor = floors.find((f) => f.id == id) || floors[0]
  $('#tabs').replaceChildren()
  for (const f of floors) {
    const tab = button(
      $('#tabs'),
      f.floor_number + ' этаж',
      () => showFloor(f.id),
      f === floor ? 'primary' : 'secondary',
    )
    tab.title = f.name
    tab.setAttribute('aria-pressed', String(f === floor))
    if (f === floor)
      $('#tabs').scrollLeft = tab.offsetLeft - $('#tabs').offsetLeft - 10
  }
  if (before !== floor?.id) {
    map.classList.remove('switch')
    void map.offsetWidth
    map.classList.add('switch')
    $('#viewport').scrollTo(0, 0)
  }
  const ready = !!floor?.image_width
  $('#viewport').hidden = $('#zoom').hidden = !ready
  $('#empty').textContent = ready
    ? ''
    : floor
      ? 'Схема этажа ещё не загружена'
      : 'Нет доступных этажей'
  const image = before === floor?.id ? map.querySelector('image') : null
  map.replaceChildren()
  if (!ready) {
    $('#choices')?.replaceChildren()
    return
  }
  height = (1000 * floor.image_height) / floor.image_width
  map.setAttribute('viewBox', '0 0 1000 ' + height)
  if (image) map.append(image)
  else
    svg('image', {
      width: 1000,
      height,
      href: '/api/floors/' + floor.id + '/image',
    })
  draw()
}
let version = 0
async function loadMap(id) {
  const token = ++version
  const prefix = 'buildings/' + building.value
  const [levels, data] = building.value
    ? await Promise.all([api(prefix + '/floors'), api(prefix + '/map')])
    : [[], { nodes: [], edges: [] }]
  if (token !== version) return
  floors = levels
  nodes = data.nodes
  edges = data.edges
  setup()
  showFloor(id)
}
async function init() {
  zoom(1)
  const list = await api('buildings')
  for (const b of list)
    building.add(
      new Option(
        list.filter((item) => item.name === b.name).length > 1
          ? b.name + ' · ' + b.address
          : b.name,
        b.id,
      ),
    )
  if (list.some((b) => b.id == params.get('building')))
    building.value = params.get('building')
  building.onchange = () => {
    zoom(1)
    loadMap()
  }
  await loadMap(params.get('floor'))
}
