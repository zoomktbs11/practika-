$('form').onsubmit = async (e) => {
  e.preventDefault()
  await api('login', 'POST', values(e.target))
  location.replace('/admin.html')
}
