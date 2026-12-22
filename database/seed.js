const fs = require('node:fs')
const { refresh } = require('./graph')
module.exports = function seed(db) {
  if (db.prepare('PRAGMA user_version').get().user_version >= 1) return
  if (!db.prepare('SELECT id FROM buildings').get()) {
    const building = db
      .prepare('INSERT INTO buildings(name,address,description) VALUES(?,?,?)')
      .run(
        'Поликлиника «Озёрная»',
        'Демонстрационное здание',
        'Вымышленный план',
      ).lastInsertRowid
    const connect = (a, b) =>
      db
        .prepare(
          'INSERT INTO edges(from_node_id,to_node_id,weight) VALUES(?,?,1)',
        )
        .run(Math.min(a, b), Math.max(a, b))
    const top = [
      ['Регистратура', 'Терапевт', 'Процедурная', 'Хирург', 'Рентген'],
      ['Невролог', 'Кардиолог', 'УЗИ', 'Офтальмолог', 'Стоматолог'],
    ]
    let stairs, lift
    for (const number of [1, 2]) {
      const image = fs.readFileSync(__dirname + '/demo/floor' + number + '.png')
      const floor = db
        .prepare(
          'INSERT INTO floors(building_id,floor_number,name,image_data,image_mime,image_width,image_height) VALUES(?,?,?,?,?,?,?)',
        )
        .run(
          building,
          number,
          number === 1 ? 'Приём и диагностика' : 'Специалисты',
          image,
          'image/png',
          2000,
          1200,
        ).lastInsertRowid
      function add(type, x, y, name, room = '') {
        return db
          .prepare(
            'INSERT INTO nodes(floor_id,type,x,y,name,room_number) VALUES(?,?,?,?,?,?)',
          )
          .run(floor, type, x / 1000, y / 600, name, room).lastInsertRowid
      }
      let previous
      for (let i = 0; i < 5; i++) {
        const x = 100 + 200 * i
        const turn = add('corridor', x, 300, 'Коридор ' + (i + 1))
        if (previous) connect(turn, previous)
        previous = turn
        connect(
          turn,
          add('room', x, 245, top[number - 1][i], String(number * 100 + i + 1)),
        )
        if (i === 0) connect(turn, add('room', x, 355, 'Санузел', 'СУ'))
        if (i === 1)
          connect(
            turn,
            add(
              'room',
              x,
              355,
              number === 1 ? 'Анализы' : 'Педиатр',
              String(number * 100 + 6),
            ),
          )
        if (i === 2 && number === 1)
          connect(turn, add('entrance', x, 550, 'Главный вход'))
        if (i === 3) {
          const id = add('elevator', x, 355, 'Лифт')
          connect(turn, id)
          if (lift) connect(lift, id)
          lift = id
        }
        if (i === 4) {
          const id = add('stairs', x, 355, 'Лестница')
          connect(turn, id)
          if (stairs) connect(stairs, id)
          stairs = id
        }
      }
    }
    refresh(building)
  }
  db.exec('PRAGMA user_version=1')
}
