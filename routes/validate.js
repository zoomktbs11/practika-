function check(ok, message = 'Проверьте заполнение полей') {
  if (!ok) throw Object.assign(new Error(message), { status: 422 })
}
function field(value, max = 100, required = true) {
  check(
    typeof value === 'string' &&
      value.length <= max &&
      (!required || value.trim()),
  )
  return value.trim()
}
module.exports = { check, field }
