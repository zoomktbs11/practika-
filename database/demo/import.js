const fs = require('node:fs')
const { sites, plan } = require('./layout')
const { refresh } = require('../graph')

module.exports = function importSites(db) {
  if (db.prepare('PRAGMA user_version').get().user_version >= 2) return
  const addBuilding = db.prepare(
    'INSERT INTO buildings(name,address,description) VALUES(?,?,?)',
  )
  const addFloor = db.prepare(
    "INSERT INTO floors(building_id,floor_number,name,image_data,image_mime,image_width,image_height) VALUES(?,?,?,?,'image/png',?,?)",
  )
  const addNode = db.prepare(
    'INSERT INTO nodes(floor_id,type,x,y,room_number,name) VALUES(?,?,?,?,?,?)',
  )
  const edge = db.prepare(
    'INSERT INTO edges(from_node_id,to_node_id,weight) VALUES(?,?,1)',
  )
  function connect(a, b) {
    edge.run(Math.min(a, b), Math.max(a, b))
  }
  for (const site of sites) {
    const address = 'Демонстрационное здание'
    if (
      db
        .prepare('SELECT id FROM buildings WHERE name=? AND address=?')
        .get(site.name, address)
    )
      continue
    const id = addBuilding.run(
      site.name,
      address,
      'Вымышленная схема',
    ).lastInsertRowid
    const shafts = new Map()
    for (const i of site.levels.keys()) {
      const level = plan(site, i)
      const image = fs.readFileSync(
        __dirname + '/' + site.key + '-' + level.number + '.png',
      )
      const floor = addFloor.run(
        id,
        level.number,
        level.name,
        image,
        image.readUInt32BE(16),
        image.readUInt32BE(20),
      ).lastInsertRowid
      const ids = level.nodes.map((n) => {
        const key = addNode.run(
          floor,
          n.type,
          n.x / level.width,
          n.y / level.height,
          n.room,
          n.name,
        ).lastInsertRowid
        if (['stairs', 'elevator'].includes(n.type)) {
          if (shafts.has(n.name)) connect(shafts.get(n.name), key)
          shafts.set(n.name, key)
        }
        return key
      })
      for (const [a, b] of level.edges) connect(ids[a], ids[b])
    }
    refresh(id)
  }
  db.exec('PRAGMA user_version=2')
}
