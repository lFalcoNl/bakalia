const { roundMoney } = require('../utils/pricing')
const mongoose = require('mongoose')
const Product = require('../models/Product')
const Order = require('../models/Order')
const cloudinary = require('../config/cloudinary')
const slugMap = require('../constants/slugToCategoryName')
const Busboy = require('busboy')

// GET /api/products[?category=slug]
exports.getAll = async (req, res) => {
  try {
    const filter = {}
    if (req.query.category) {
      const categoryName = slugMap[String(req.query.category)]
      // Порожній результат, якщо slug некоректний
      if (!categoryName) return res.json([])
      filter.category = categoryName
    }
    // lean(): plain objects, no Mongoose documents to build for every product
    const products = await Product.find(filter).sort({ createdAt: -1 }).lean()
    res.json(products)
  } catch (err) {
    console.error('productController.getAll error:', err)
    res.status(500).json({ msg: 'Помилка отримання товарів' })
  }
}

// GET /api/products/:id
exports.getById = async (req, res) => {
  try {
    const prod = await Product.findById(req.params.id)
    if (!prod) return res.status(404).json({ msg: 'Товар не знайдено' })
    res.json(prod)
  } catch (err) {
    console.error('productController.getById error:', err)
    res.status(500).json({ msg: 'Помилка отримання товару' })
  }
}

// GET /api/products/category/:slug
exports.getByCategory = async (req, res) => {
  try {
    const { slug } = req.params
    const categoryName = slugMap[slug]

    if (!categoryName) {
      return res.status(404).json({ msg: 'Категорія не знайдена' })
    }

    const products = await Product.find({ category: categoryName }).sort({ createdAt: -1 }).lean()
    res.json(products)
  } catch (err) {
    console.error('productController.getByCategory error:', err)
    res.status(500).json({ msg: 'Помилка отримання категорії' })
  }
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // Cloudinary free plan limit
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/gif'])

class HttpError extends Error {
  constructor(status, msg) { super(msg); this.status = status }
}

// Parse a multipart product form. Uploads the image (if any) to Cloudinary.
// Every failure rejects the promise instead of crashing the server.
function parseMultipart(req, publicId) {
  return new Promise((resolve, reject) => {
    const fields = {}
    let uploadPromise = null
    let bb
    try {
      bb = Busboy({ headers: req.headers, limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 30, fieldSize: 100 * 1024 } })
    } catch (err) {
      return reject(new HttpError(400, 'Невірний формат форми'))
    }

    bb.on('field', (name, val) => { fields[name] = val })
    bb.on('file', (name, fileStream, info) => {
      if (name !== 'image' || uploadPromise) return fileStream.resume()
      if (!IMAGE_TYPES.has(info.mimeType)) {
        fileStream.resume()
        uploadPromise = Promise.reject(new HttpError(400, 'Дозволені лише зображення (JPG, PNG, WEBP, HEIC, GIF)'))
        uploadPromise.catch(() => {}) // handled after 'close'
        return
      }
      uploadPromise = new Promise((res, rej) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { folder: 'products', public_id: publicId, resource_type: 'image' },
          (error, result) => (error ? rej(error) : res(result.secure_url))
        )
        fileStream.on('limit', () => {
          rej(new HttpError(413, 'Зображення завелике (максимум 10 МБ)'))
          // Stop sending to Cloudinary, but keep draining the request so the form can finish.
          fileStream.unpipe(uploadStream)
          uploadStream.destroy()
          fileStream.resume()
        })
        fileStream.on('error', rej)
        uploadStream.on('error', rej)
        fileStream.pipe(uploadStream)
      })
      uploadPromise.catch(() => {}) // handled after 'close'
    })
    bb.on('error', () => reject(new HttpError(400, 'Невірний формат форми')))
    bb.on('close', async () => {
      try {
        if (uploadPromise) fields.image = await uploadPromise
        resolve(fields)
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
    req.pipe(bb)
  })
}

// Price rules: bad numbers here would give wrong totals everywhere.
// Price 0 means "out of stock". Normalises money to kopecks.
function checkPrices(data) {
  const isMoney = n => Number.isFinite(n) && n >= 0 && n <= 1e7
  if (!isMoney(data.price)) return 'Ціна має бути числом від 0'
  data.price = roundMoney(data.price)
  if (!Number.isInteger(data.minOrder) || data.minOrder < 1 || data.minOrder > 10000) {
    return 'Мінімальна кількість має бути цілим числом від 1'
  }
  // A lower price needs both parts. An incomplete one (only a quantity, only a
  // price, or a price of 0) means "no lower price": 51 live products were saved
  // that way, and editing them must keep working, so it is cleared, not refused.
  if (data.wholesalePrice === null || data.wholesaleMinQty === null || data.wholesalePrice === 0) {
    data.wholesalePrice = null
    data.wholesaleMinQty = null
  }
  if (data.wholesalePrice !== null) {
    if (!isMoney(data.wholesalePrice)) return 'Нижча ціна має бути числом більшим за 0'
    data.wholesalePrice = roundMoney(data.wholesalePrice)
    if (data.price > 0 && data.wholesalePrice >= data.price) return 'Нижча ціна має бути меншою за звичайну'
    if (!Number.isInteger(data.wholesaleMinQty) || data.wholesaleMinQty < data.minOrder || data.wholesaleMinQty > 10000) {
      return 'Кількість для нижчої ціни має бути цілим числом, не меншим за мінімальну'
    }
  }
  return null
}

// shared create & update handler
async function handleUpsert(req, res, isUpdate = false) {
  const action = isUpdate ? 'update' : 'create'
  try {
    const contentType = req.headers['content-type'] || ''
    const fields = contentType.includes('multipart/form-data')
      ? await parseMultipart(req, isUpdate ? req.params.id : Date.now().toString())
      : (req.body || {})

    const data = {
      name: fields.name,
      price: Number(fields.price),
      category: fields.category,
      minOrder: fields.minOrder ? Number(fields.minOrder) : 1,
      wholesalePrice: fields.wholesalePrice
        ? Number(fields.wholesalePrice)
        : null,

      wholesaleMinQty: fields.wholesaleMinQty
        ? Number(fields.wholesaleMinQty)
        : null,
    }

    const invalid = checkPrices(data)
    if (invalid) return res.status(400).json({ msg: invalid })

    if (fields.image) data.image = fields.image

    let product
    if (isUpdate) {
      product = await Product.findByIdAndUpdate(req.params.id, data, {
        new: true,
        runValidators: true,
      })
      if (!product) return res.status(404).json({ msg: 'Товар не знайдено' })
      return res.json(product)
    } else {
      product = await new Product(data).save()
      return res.status(201).json(product)
    }
  } catch (err) {
    console.error(`productController.${action} error:`, err.message || err)
    if (err instanceof HttpError) return res.status(err.status).json({ msg: err.message })
    if (err && err.http_code) return res.status(400).json({ msg: 'Cloudinary не прийняв зображення: ' + err.message })
    return res.status(500).json({
      msg: isUpdate ? 'Помилка оновлення товару' : 'Помилка створення товару',
    })
  }
}

exports.create = (req, res) => handleUpsert(req, res, false)
exports.update = (req, res) => handleUpsert(req, res, true)

// DELETE /api/products/:id
exports.remove = async (req, res) => {
  try {
    const prod = await Product.findById(req.params.id)
    if (!prod) return res.status(404).json({ msg: 'Товар не знайдено' })

    // Cloudinary cleanup
    if (prod.image) {
      const parts = prod.image.split('/')
      const filename = parts.pop()
      const folder = parts.pop()
      const publicId = `${folder}/${filename.split('.').shift()}`
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
    }

    // Remove product from new orders
    await Order.updateMany(
      {
        'products.productId': prod._id,
        status: 'new',
      },
      {
        $pull: { products: { productId: prod._id } },
      }
    )

    // Remove empty new orders
    await Order.deleteMany({
      products: mongoose.trusted({ $size: 0 }), // trusted: sanitizeFilter is on
      status: 'new',
    })

    await prod.deleteOne()

    res.json({ msg: 'Товар і зображення видалені' })
  } catch (err) {
    console.error('productController.remove error:', err)
    res.status(500).json({ msg: 'Помилка видалення товару' })
  }
}
