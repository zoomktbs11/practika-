// Каждая строка задаёт границы крыльев и колонки поперечных проходов.
const sites = [
  {
    key: 'hospital',
    name: 'Городская клиническая больница',
    cores: [2, 8],
    levels: [
      [
        'Приёмное отделение',
        [
          [0, 10],
          [0, 10],
        ],
        [[1, 5, 9]],
      ],
      [
        'Хирургия',
        [
          [0, 9],
          [1, 10],
        ],
        [[2, 7]],
      ],
      [
        'Кардиология',
        [
          [1, 10],
          [0, 9],
        ],
        [[1, 4, 8]],
      ],
      [
        'Неврология',
        [
          [0, 10],
          [2, 9],
        ],
        [[3, 6, 9]],
      ],
      [
        'Восстановительная медицина',
        [
          [2, 9],
          [0, 10],
        ],
        [[2, 8]],
      ],
    ],
  },
  {
    key: 'center',
    name: 'Многопрофильный медицинский центр',
    cores: [1, 6],
    levels: [
      [
        'Диагностика',
        [
          [0, 7],
          [0, 8],
        ],
        [[0, 3, 7]],
      ],
      [
        'Стоматология',
        [
          [0, 8],
          [1, 7],
        ],
        [[2, 6]],
      ],
      [
        'Офтальмология',
        [
          [1, 7],
          [0, 8],
        ],
        [[1, 4, 6]],
      ],
      [
        'Педиатрия',
        [
          [0, 8],
          [0, 8],
        ],
        [[1, 5, 8]],
      ],
    ],
  },
  {
    key: 'clinic',
    name: 'Областная поликлиника',
    cores: [1, 7],
    levels: [
      [
        'Первичный приём',
        [
          [0, 8],
          [0, 8],
          [0, 8],
        ],
        [
          [0, 4, 8],
          [1, 4, 7],
        ],
      ],
      [
        'Лабораторная диагностика',
        [
          [0, 7],
          [1, 8],
          [1, 8],
        ],
        [
          [1, 6],
          [2, 5, 8],
        ],
      ],
      [
        'Терапия',
        [
          [1, 8],
          [0, 7],
          [0, 8],
        ],
        [
          [1, 3, 7],
          [0, 6],
        ],
      ],
      [
        'Женская консультация',
        [
          [0, 8],
          [2, 7],
          [0, 8],
        ],
        [
          [2, 7],
          [3, 6],
        ],
      ],
      [
        'Консультативное отделение',
        [
          [1, 8],
          [0, 8],
          [1, 7],
        ],
        [
          [2, 4, 7],
          [1, 5, 7],
        ],
      ],
      [
        'Физиотерапия',
        [
          [0, 7],
          [0, 8],
          [0, 7],
        ],
        [
          [0, 5],
          [2, 4, 7],
        ],
      ],
    ],
  },
]
const specialties = [
  [
    'Осмотр|Травматолог|Перевязочная|Смотровая|Хирург|Терапевт',
    'Хирург|Перевязочная|Анестезиолог|Осмотр|Травматолог|Консультации',
    'Кардиолог|ЭКГ|ЭхоКГ|Холтер|Эргометрия|Измерение АД',
    'Невролог|ЭЭГ|Логопед|Нейропсихолог|ЭНМГ|Массаж',
    'Зал ЛФК|Массаж|Реабилитолог|Физиотерапия|Эрготерапия|Механотерапия',
  ],
  [
    'УЗИ|Рентген|ЭКГ|МРТ|КТ|Спирометрия',
    'Стоматолог|Гигиенист|Ортодонт|Ортопед|Хирург|Рентген',
    'Офтальмолог|Периметрия|Тонометрия|Оптика|Подбор линз|Томография',
    'Педиатр|Прививочная|Игровая|Логопед|Детский ЛОР|Психолог',
  ],
  [
    'Терапевт|Доврачебный приём|Спортврач|Вакцинация|Профосмотр|Флюорография',
    'Забор крови|Биохимия|Гематология|Микроскопия|Анализы|Иммунология',
    'Терапевт|Пульмонолог|Эндокринолог|Кардиолог|Нефролог|Гастроэнтеролог',
    'Акушер|Гинеколог|УЗИ|КТГ|Маммолог|Психолог',
    'Хирург|Офтальмолог|Уролог|Аллерголог|Дерматолог|Отоларинголог',
    'Физиотерапевт|Ингаляции|Массаж|Светотерапия|Электротерапия|Зал ЛФК',
  ],
]
const shared = [
  'Процедурная',
  'Пост медсестры',
  'Консультации',
  'Ординаторская',
  'Заведующий',
  'Персонал',
  'Архив',
  'Обработка',
  'Материалы',
  'Инструктаж',
  'Справочная',
  'Гардероб',
  'Кабинет врача',
  'Обследование',
  'Координатор',
  'Обучение',
  'Приём пациентов',
  'Врач-эксперт',
  'Дневной стационар',
  'Кабинет связи',
  'Психолог',
  'Измерение АД',
  'Ассистент',
  'Старшая медсестра',
  'УЗИ',
  'ЭКГ',
]
const pitch = 180,
  depth = 142,
  gap = 56
function plan(site, index) {
  const [name, wings, bridges] = site.levels[index]
  const number = index + 1
  const width =
    (Math.max(...site.levels.flatMap((l) => l[1].map((w) => w[1]))) + 1) *
      pitch +
    120
  const height = wings.length * 434 + 80
  const nodes = [],
    edges = [],
    rooms = [],
    halls = []
  const X = (c) => 150 + c * pitch,
    Y = (r) => 260 + 434 * r
  function add(type, x, y, title, room = '') {
    return nodes.push({ type, x, y, name: title, room }) - 1
  }
  const connect = (a, b) => edges.push([a, b])
  const topics = specialties[sites.indexOf(site)][index].split('|')
  const names = [...topics, ...shared.filter((n) => !topics.includes(n))]
  let serial = 0,
    sequence = 0
  const junctions = []
  wings.forEach(([left, right], r) => {
    const y = Y(r)
    const row = {}
    junctions.push(row)
    halls.push([X(left) - 90, y - gap, (right - left + 1) * pitch, 2 * gap])
    const outside = r === 0 ? -1 : 1
    const available = []
    for (let j = left; j <= right; j++) {
      if (
        r > 0 && r < wings.length - 1
          ? bridges[r].includes(j)
          : site.cores.includes(j)
      )
        continue
      available.push(j)
    }
    const reception = !r ? available.shift() : null
    const wc = available.pop()
    const waiting = available[(index + r) % available.length]
    for (let c = left; c <= right; c++) {
      const x = X(c)
      row[c] = add('corridor', x, y, 'Коридор ' + (r + 1) + ' · ' + (c + 1))
      if (c > left) connect(row[c - 1], row[c])
      if (bridges[r - 1]?.includes(c)) {
        connect(junctions[r - 1][c], row[c])
        halls.push([x - 90, Y(r - 1) + gap, pitch, y - Y(r - 1) - gap * 2])
      }
      if (!index && !r && c === left)
        connect(row[c], add('entrance', x - 90, y, 'Главный вход'))
      for (const side of [-1, 1]) {
        if (bridges[side < 0 ? r - 1 : r]?.includes(c)) continue
        const outer = side < 0 ? r === 0 : r === wings.length - 1
        const core = site.cores.indexOf(c)
        let type = 'room',
          title,
          code = ''
        if (outer && core >= 0) {
          type = (core === 0) === side < 0 ? 'stairs' : 'elevator'
          title =
            (type === 'stairs' ? 'Лестница ' : 'Лифт ') + (side < 0 ? 'А' : 'Б')
        } else {
          code = String(number * 100 + ++serial)
          if (c === reception && side === outside) title = 'Регистратура'
          else if (c === wc && side === outside) title = 'Санузел'
          else if (c === waiting && side === outside) title = 'Зона ожидания'
          else title = names[sequence++ % names.length]
        }
        const door = y + gap * side
        rooms.push({ x, y: door, side, type, title, code, r })
        connect(row[c], add(type, x, door, title, code))
      }
    }
  })
  return { name, number, width, height, nodes, edges, rooms, halls }
}
module.exports = { sites, plan, depth }
