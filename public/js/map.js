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
  const compact = map.classList.contains('dense')
  const g = svg('g', {
    transform:
      'translate(' + x + ' ' + y + ')' + (compact ? ' scale(0.61)' : ''),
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
const viewport = $('#viewport')
let baseWidth = 0,
  drag = null,
  suppressClick = false
const maxZoom = 8
function zoom(
  value,
  x = viewport.clientWidth / 2,
  y = viewport.clientHeight / 2,
) {
  const rect = map.getBoundingClientRect()
  const frame = viewport.getBoundingClientRect()
  const u = rect.width ? (frame.left + x - rect.left) / rect.width : 0.5
  const v = rect.height ? (frame.top + y - rect.top) / rect.height : 0.5
  scale = Math.min(maxZoom, Math.max(1, value))
  $('#percent').textContent = Math.round(scale * 100) + '%'
  $('#minus').disabled = scale === 1
  $('#plus').disabled = scale === maxZoom
  map.style.width = baseWidth * scale + 'px'
  viewport.classList.toggle('zoomed', scale > 1)
  if (scale === 1) viewport.scrollTo(0, 0)
  else viewport.scrollTo(u * map.clientWidth - x, v * map.clientHeight - y)
}
function sizeMap() {
  if (viewport.hidden || !floor) return
  baseWidth = Math.min(
    viewport.clientWidth,
    (window.innerHeight * 0.7 * 1000) / height,
  )
  viewport.style.height = Math.ceil((baseWidth * height) / 1000) + 'px'
  zoom(scale)
}
function frameRoute(points) {
  if (!points.length) return
  const x = points.map((p) => p.x),
    y = points.map((p) => p.y)
  const left = Math.min(...x),
    right = Math.max(...x),
    top = Math.min(...y),
    bottom = Math.max(...y)
  const w = viewport.clientWidth / (baseWidth * (right - left + 0.18))
  const h =
    viewport.clientHeight /
    (((baseWidth * height) / 1000) * (bottom - top + 0.18))
  zoom(Math.min(w, h, 3.5))
  viewport.scrollTo(
    ((left + right) * map.clientWidth) / 2 - viewport.clientWidth / 2,
    ((top + bottom) * map.clientHeight) / 2 - viewport.clientHeight / 2,
  )
}
window.addEventListener('resize', sizeMap)
$('#plus').onclick = () => zoom(scale * 1.35)
$('#minus').onclick = () => zoom(scale / 1.35)
$('#fit').onclick = () => zoom(1)
viewport.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || !e.deltaY || (scale === 1 && e.deltaY > 0)) return
    e.preventDefault()
    const box = viewport.getBoundingClientRect()
    zoom(
      scale * (e.deltaY < 0 ? 1.18 : 1 / 1.18),
      e.clientX - box.left,
      e.clientY - box.top,
    )
  },
  { passive: false },
)
map.onpointerdown = (e) => {
  suppressClick = false
  if (e.button !== 0 || !e.isPrimary || scale === 1) return
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    left: viewport.scrollLeft,
    top: viewport.scrollTop,
  }
}
map.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId || !e.buttons) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (!suppressClick && Math.hypot(dx, dy) < 5) return
  suppressClick = true
  map.setPointerCapture(e.pointerId)
  viewport.classList.add('dragging')
  viewport.scrollTo(drag.left - dx, drag.top - dy)
}
function finishDrag(e) {
  if (drag?.id === e.pointerId) {
    drag = null
    viewport.classList.remove('dragging')
  }
}
map.onpointerup = map.onpointercancel = map.onlostpointercapture = finishDrag
map.addEventListener(
  'click',
  (e) => {
    if (suppressClick && e.detail) {
      e.stopImmediatePropagation()
      suppressClick = false
    }
  },
  true,
)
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
    scale = 1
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
  sizeMap()
  map.classList.toggle(
    'dense',
    nodes.filter((n) => n.floor_id === floor.id).length > 20,
  )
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
