const express = require('express')
const router = express.Router()
const sharp = require('sharp')
const { db, transaction } = require('../database/db')
const { check, field } = require('./validate')
const admin = require('../middleware/auth')
router.get('/:id/image', (req, res) => {
  const floor = db
    .prepare('SELECT image_data,image_mime FROM floors WHERE id=?')
    .get(req.params.id)
  if (!floor?.image_data) return res.status(404).end()
  res.type(floor.image_mime).send(Buffer.from(floor.image_data))
})
router.post('/', admin, (req, res) => {
  const { id, building_id, floor_number, name } = req.body || {}
  check(/^-?\d{1,3}$/.test(field(floor_number, 4)), 'Укажите целый номер этажа')
  const args = [field(name), Number(floor_number), field(building_id, 12)]
  if (id) {
    check(
      db
        .prepare(
          'UPDATE floors SET name=?,floor_number=? WHERE building_id=? AND id=?',
        )
        .run(...args, field(id, 12)).changes,
    )
    return res.json({ id })
  }
  res.json({
    id: db
      .prepare(
        'INSERT INTO floors(name,floor_number,building_id) VALUES(?,?,?)',
      )
      .run(...args).lastInsertRowid,
  })
})
router.put(
  '/:id/image',
  admin,
  express.raw({
    type: ['image/png', 'image/jpeg', 'image/webp'],
    limit: '5mb',
  }),
  async (req, res) => {
    check(Buffer.isBuffer(req.body), 'Выберите PNG, JPEG или WebP')
    const bytes = req.body
    const signature = bytes.subarray(0, 12).toString('hex')
    check(
      signature.startsWith('89504e470d0a1a0a') ||
        signature.startsWith('ffd8ff') ||
        /^52494646.{8}57454250$/.test(signature),
      'Недопустимый формат схемы',
    )
    let image
    try {
      const input = sharp(req.body, {
        limitInputPixels: 24000000,
        failOn: 'warning',
      })
      const meta = await input.metadata()
      if (
        !['png', 'jpeg', 'webp'].includes(meta.format) ||
        req.get('Content-Type') !== 'image/' + meta.format ||
        meta.pages > 1
      )
        throw Error()
      image = await input
        .rotate()
        .toFormat(meta.format, { quality: 95 })
        .toBuffer({ resolveWithObject: true })
    } catch {
      check(
        false,
        'Нужна корректная статичная схема PNG, JPEG или WebP до 24 Мп',
      )
    }
    const { width, height, format } = image.info
    check(image.data.length <= 5242880, 'После обработки схема превышает 5 МБ')
    transaction(() => {
      check(
        db
          .prepare(
            'UPDATE floors SET image_data=?,image_mime=?,image_width=?,image_height=? WHERE id=?',
          )
          .run(image.data, 'image/' + format, width, height, req.params.id)
          .changes,
        'Этаж не найден',
      )
      require('../database/graph').refresh(
        db
          .prepare('SELECT building_id FROM floors WHERE id=?')
          .get(req.params.id).building_id,
      )
    })
    res.json({})
  },
)
module.exports = router
