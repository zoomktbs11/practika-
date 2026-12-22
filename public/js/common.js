const $ = (s) => document.querySelector(s)
function el(parent, tag, text = '', cls = '') {
  const e = document.createElement(tag)
  e.textContent = text
  e.className = cls
  parent.append(e)
  return e
}
function button(parent, text, action, cls = 'secondary') {
  const b = el(parent, 'button', text, cls)
  b.type = 'button'
  b.onclick = action
  return b
}
let timer
function notice(text, success = false) {
  const n = $('#notice')
  const host = success
    ? document.body
    : document.querySelector('dialog[open]') || document.body
  host.append(n)
  n.onclick = () => (n.hidden = true)
  n.classList.toggle('ok', success)
  n.textContent = text
  n.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (n.hidden = true), success ? 2300 : 5500)
}
window.onunhandledrejection = (e) => {
  e.preventDefault()
  notice(
    e.reason.message === 'Failed to fetch'
      ? 'Сервер недоступен. Проверьте соединение.'
      : e.reason.message,
  )
}
async function api(path, method = 'GET', data) {
  const image = data instanceof File
  const response = await fetch('/api/' + path, {
    method,
    headers:
      method === 'GET'
        ? {}
        : {
            'Content-Type': image ? data.type : 'application/json',
            'X-MedWay': '1',
          },
    body: image ? data : JSON.stringify(data),
  })
  if (response.status === 401 && path !== 'login')
    location.replace('/login.html')
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result
}
function values(form) {
  return Object.fromEntries(new FormData(form))
}
if ($('#logout'))
  $('#logout').onclick = async () => {
    await api('logout', 'POST')
    location.replace('/')
  }
function confirmAction(message, action = 'Удалить') {
  const dialog = el(document.body, 'dialog')
  el(
    dialog,
    'h2',
    action === 'Удалить' ? 'Подтвердите удаление' : 'Замена схемы',
  )
  el(dialog, 'p', message)
  const row = el(dialog, 'div', '', 'row')
  button(row, 'Отмена', () => dialog.close())
  button(
    row,
    action,
    () => dialog.close('yes'),
    action === 'Удалить' ? 'danger' : 'primary',
  )
  dialog.showModal()
  return new Promise(
    (resolve) =>
      (dialog.onclose = () => {
        dialog.remove()
        resolve(dialog.returnValue === 'yes')
      }),
  )
}
