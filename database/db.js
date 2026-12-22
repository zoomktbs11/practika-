const { DatabaseSync } = require('node:sqlite')
const db = new DatabaseSync(process.env.DB_FILE || __dirname + '/medway.sqlite')
db.exec(require('node:fs').readFileSync(__dirname + '/schema.sql', 'utf8'))
function transaction(action) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = action()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
module.exports = { db, transaction }
if (!db.prepare('SELECT id FROM users').get())
  db.prepare('INSERT INTO users(username,password_hash) VALUES(?,?)').run(
    'admin',
    require('bcryptjs').hashSync('Admin123', 10),
  )
transaction(() => require('./seed')(db))
transaction(() => require('./demo/import')(db))
