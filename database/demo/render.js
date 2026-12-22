// Пересборка PNG из той же геометрии, которая используется для графа.
const sharp = require('sharp')
const { sites, plan, depth } = require('./layout')
function render(site, level) {
  const { width, height, name, number, halls, rooms } = plan(site, level)
  const svg = []
  const rect = (x, y, w, h, fill, stroke = 'none', sw = 2) =>
    svg.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`,
    )
  const line = (x, y, u, v, color, w = 2) =>
    svg.push(
      `<path d="M${x} ${y} L${u} ${v}" stroke="${color}" stroke-width="${w}"/>`,
    )
  const text = (x, y, value, size = 17, color = '#263f5a', align = 'middle') =>
    svg.push(
      `<text x="${x}" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-weight="600" font-size="${size}" text-anchor="${align}" fill="${color}">${value}</text>`,
    )
  const wall = '#586f89',
    hall = '#fdfefe'
  rect(0, 0, width, height, '#f1f5f9')
  text(60, 40, site.name, 23, '#334f70', 'start')
  text(width - 60, 40, number + ' этаж   /   ' + name, 22, '#345e93', 'end')
  for (const box of halls) rect(...box, hall, wall, 4)
  for (const box of halls) rect(...box, hall)
  if (number === 1) rect(55, 225, 12, 70, hall)
  for (const { x, y, side, type, title, r } of rooms) {
    const core = type !== 'room',
      wc = title === 'Санузел',
      waiting = title === 'Зона ожидания',
      desk = title === 'Регистратура'
    const fill = core
      ? '#ebe6fa'
      : wc
        ? '#e4e9ef'
        : waiting
          ? '#fff1d7'
          : desk
            ? '#d2f3e5'
            : ['#deedfd', '#e4f2f1', '#e6eafb'][(r + level) % 3]
    const edge = y + side * depth
    rect(x - 90, Math.min(edge, y), 180, depth, fill, wall, 3)
    line(x - 39, edge, x + 39, edge, '#9cc0df', 5)
    line(x - 24, y, x + 24, y, hall, 5)
    line(x - 24, y, x - 24, y + side * 38, '#8ba4ba')
    svg.push(
      `<path d="M${x - 24} ${y + side * 38} Q${x + 15} ${y + side * 38} ${x + 15} ${y}" fill="none" stroke="#a8bdce" stroke-dasharray="4 3"/>`,
    )
    const cy = y + side * 103
    if (core) {
      if (type === 'stairs') {
        for (let i = -4; i <= 4; i++)
          line(x + i * 10, cy - 16, x + i * 10, cy + 16, '#8374aa')
        rect(x - 40, cy - 16, 80, 32, 'none', '#8374aa')
      } else {
        rect(x - 23, cy - 18, 46, 36, '#d7cfee', '#8173a6')
        line(x, cy - 18, x, cy + 18, '#8173a6')
      }
    } else if (waiting || desk) {
      for (let i = -2; i <= 2; i++)
        rect(x + i * 22 - 8, cy - 7, 16, 14, desk ? '#8bcfbb' : '#e6bf78')
      if (desk) rect(x - 56, cy + side * 13 - 3, 112, 6, '#569e89')
    } else if (!wc) {
      rect(x + 48, cy - 15, 23, 30, 'none', '#a5bace')
      rect(x + 30, cy - 7, 12, 14, '#bfcede')
    }
    const words =
      title.length > 13 && title.includes(' ') ? title.split(' ') : [title]
    words.forEach((v, i) =>
      text(
        x,
        y +
          side * (core || waiting || desk ? 61 : 76) +
          6 +
          20 * (i - (words.length - 1) / 2),
        v,
        v.length > 13 ? 16 : 18,
      ),
    )
  }
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${height * 2}" viewBox="0 0 ${width} ${height}">${svg.join('')}</svg>`
  return sharp(Buffer.from(xml))
    .png()
    .toFile(__dirname + '/' + site.key + '-' + number + '.png')
}
async function main() {
  for (const site of sites)
    for (const i of site.levels.keys()) await render(site, i)
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
