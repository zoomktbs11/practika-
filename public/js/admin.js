let active
function fill(form, item) {
  for (const input of form.elements)
    if (input.name) input.value = item[input.name] ?? ''
}
function editBuilding(item = {}) {
  fill($('#building'), item)
  $('#bt').textContent = item.id ? 'Изменить учреждение' : 'Новое учреждение'
}
function editFloor(item = {}) {
  fill($('#floor'), item)
  $('#file').value = ''
  $('#ft').textContent = item.id ? 'Изменить этаж' : 'Новый этаж'
  $('#floor').dataset.image = item.image_width ? 'yes' : ''
}
async function remove(path, item) {
  if (
    !confirm(
      'Удалить «' + item.name + '» вместе со схемами, точками и связями?',
    )
  )
    return
  await api(path + '/' + item.id, 'DELETE')
  await load(active?.id)
}
async function load(id) {
  const list = await api('buildings')
  active = list.find((b) => b.id == id) || list[0]
  editBuilding()
  $('#buildings').replaceChildren()
  for (const b of list) {
    const row = el($('#buildings'), 'div', '', 'row')
    button(
      row,
      b.name,
      () => load(b.id),
      b === active ? 'primary' : 'secondary',
    )
    button(row, 'Изменить', () => {
      editBuilding(b)
      $('#building input[name=name]').focus()
    })
    button(row, 'Удалить', () => remove('buildings', b), 'danger')
  }
  await floors()
}
async function floors() {
  const current = active
  $('#floors').replaceChildren()
  $('#place').textContent = active?.name || 'Сначала добавьте учреждение'
  $('#floor').hidden = !active
  editFloor()
  if (!active) return
  const list = await api('buildings/' + active.id + '/floors')
  if (current !== active) return
  for (const f of list) {
    const row = el($('#floors'), 'div', '', 'row')
    el(row, 'b', f.floor_number + ' · ' + f.name)
    button(row, 'Изменить', () => {
      editFloor(f)
      $('#floor input[name=floor_number]').focus()
    })
    if (f.image_width)
      el(row, 'a', 'Редактор').href =
        '/editor.html?building=' + active.id + '&floor=' + f.id
    else el(row, 'small', 'Без схемы')
    button(row, 'Удалить', () => remove('floors', f), 'danger')
  }
}
$('#new').onclick = () => editBuilding()
$('#clear').onclick = () => editFloor()
$('#building').onsubmit = async (e) => {
  e.preventDefault()
  const b = await api('buildings', 'POST', values(e.target))
  await load(b.id)
}
$('#floor').onsubmit = async (e) => {
  e.preventDefault()
  const form = e.target
  const file = $('#file').files[0]
  if (file?.size > 5242880) return notice('Максимальный размер — 5 МБ')
  if (
    file &&
    form.dataset.image &&
    !confirm(
      'Заменить схему? Расположение точек и маршрутов может потребовать корректировки.',
    )
  )
    return
  const data = { ...values(form), building_id: String(active.id) }
  const f = await api('floors', 'POST', data)
  form.elements.id.value = f.id
  if (file) {
    try {
      await api('floors/' + f.id + '/image', 'PUT', file)
    } catch (error) {
      await floors()
      throw Error('Этаж сохранён без изменения схемы. ' + error.message)
    }
  }
  await floors()
}
load()
