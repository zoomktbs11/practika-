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
  n.classList.toggle('ok', success)
  n.textContent = text
  n.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (n.hidden = true), 5500)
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
