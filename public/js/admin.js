let active
function edit(type, item = {}) {
  const form = $('#' + type)
  form.reset()
  for (const input of form.elements)
    if (input.name) input.value = item[input.name] ?? ''
  if (type === 'floor') {
    $('#ft').textContent = item.id ? 'Изменить этаж' : 'Новый этаж'
    $('#warning').hidden = !item.image_width
  } else
    $('#bt').textContent = item.id ? 'Изменить учреждение' : 'Новое учреждение'
  $('#notice').hidden = true
  form.parentNode.showModal()
}
async function remove(path, item) {
  if (
    !(await confirmAction(
      'Удалить «' +
        item.name +
        '» вместе со схемами, точками и связями? Это действие нельзя отменить.',
    ))
  )
    return
  await api(path + '/' + item.id, 'DELETE')
  await load(active?.id)
  notice('Запись удалена', true)
}
function actions(row, type, item) {
  const group = el(row, 'div', '', 'row')
  button(group, 'Изменить', () => edit(type, item))
  button(group, 'Удалить', () => remove(type + 's', item), 'danger')
}
async function load(id) {
  const list = await api('buildings')
  active = list.find((b) => b.id == id) || list[0]
  $('#buildings').replaceChildren()
  for (const b of list) {
    const row = el($('#buildings'), 'div', '', 'record')
    const pick = button(row, b.name, () => load(b.id), 'pick identity')
    pick.setAttribute('aria-pressed', String(b === active))
    if (b.address) el(pick, 'small', b.address)
    actions(row, 'building', b)
  }
  await floors()
}
async function floors() {
  const current = active
  $('#floors').replaceChildren()
  $('#place').textContent = active?.name || 'Сначала добавьте учреждение'
  $('#address').textContent = active?.address || ''
  $('#addFloor').hidden = !active
  if (!active) return
  const list = await api('buildings/' + active.id + '/floors')
  if (current !== active) return
  if (!list.length)
    el(
      $('#floors'),
      'p',
      'Этажей пока нет. Добавьте этаж и загрузите его схему.',
    )
  for (const f of list) {
    const row = el($('#floors'), 'div', '', 'record')
    if (f.image_width) {
      const img = el(row, 'img')
      img.src = '/api/floors/' + f.id + '/image'
      img.alt = 'План этажа ' + f.floor_number
    }
    const info = el(row, 'div', '', 'identity')
    el(info, 'b', f.floor_number + ' этаж · ' + f.name)
    el(
      info,
      'small',
      f.image_width
        ? f.image_width + ' × ' + f.image_height + ' пикс.'
        : 'Схема не загружена',
    )
    if (f.image_width)
      el(row, 'a', 'Открыть редактор').href =
        '/editor.html?building=' + active.id + '&floor=' + f.id
    actions(row, 'floor', f)
  }
}
$('#new').onclick = () => edit('building')
$('#addFloor').onclick = () => edit('floor')
for (const b of document.querySelectorAll('.cancel'))
  b.onclick = () => b.closest('dialog').close()
$('#building').onsubmit = async (e) => {
  e.preventDefault()
  const b = await api('buildings', 'POST', values(e.target))
  e.target.parentNode.close()
  await load(b.id)
  notice('Учреждение сохранено', true)
}
$('#floor').onsubmit = async (e) => {
  e.preventDefault()
  const form = e.target
  const file = $('#file').files[0]
  if (file?.size > 5242880) return notice('Максимальный размер — 5 МБ')
  if (
    file &&
    !$('#warning').hidden &&
    !(await confirmAction(
      'Точки останутся на прежних координатах. Проверьте проходы после замены.',
      'Заменить',
    ))
  )
    return
  const data = { ...values(form), building_id: String(active.id) }
  const f = await api('floors', 'POST', data)
  form.elements.id.value = f.id
  $('#ft').textContent = 'Изменить этаж'
  if (file) {
    try {
      await api('floors/' + f.id + '/image', 'PUT', file)
    } catch (error) {
      await floors()
      throw Error('Этаж сохранён без изменения схемы. ' + error.message)
    }
  }
  form.parentNode.close()
  await floors()
  notice('Этаж сохранён', true)
}
load()
