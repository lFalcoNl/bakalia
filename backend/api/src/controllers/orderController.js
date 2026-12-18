const mongoose = require('mongoose')
const Order = require('../models/Order')
const Product = require('../models/Product')
const User = require('../models/User')

const MIN_ORDER_TOTAL = 2000   // ₴, same rule as the cart page
const MAX_LINES = 200
const MAX_QTY = 10000
const round1 = n => Math.round(n * 10) / 10

// Wholesale price applies only when the product really has one (> 0).
function unitPrice(prod, qty) {
  const wp = Number(prod.wholesalePrice)
  const wq = Number(prod.wholesaleMinQty)
  return wp > 0 && wq > 0 && qty >= wq ? wp : Number(prod.price)
}

// Снапшот товарів
async function snapshotProducts(items) {
  return Promise.all(
    items.map(async item => {
      const prod = await Product.findById(item.productId)

      if (!prod) {
        return {
          productId: item.productId,
          name: '[товар видалено]',
          price: Number(item.price) || 0,
          quantity: Number(item.quantity)
        }
      }
      
      const qty = Number(item.quantity)

      return {
        productId: prod._id,
        name: prod.name,
        price: unitPrice(prod, qty),
        quantity: qty
      }
    })
  )
}


// Снапшот юзера
async function snapshotUser(userId) {
  const u = await User.findById(userId, 'surname phone street')
  if (!u) {
    console.warn('⚠️ User not found:', userId)
    return {
      userName: '[користувача видалено]',
      userPhone: '',
      userStreet: ''
    }
  }
  return {
    userName: u.surname,
    userPhone: u.phone,
    userStreet: u.street
  }
}

// GET /orders — всі замовлення
exports.getAll = async (_req, res) => {
  try {
    const raws = await Order.find().sort({ createdAt: -1 }).lean()

    const orders = await Promise.all(
      raws.map(async o => {
        if (o.status === 'new') {
          const prods = await snapshotProducts(o.products)
          return { ...o, products: prods }
        }
        return o
      })
    )

    res.json(orders)
  } catch (err) {
    console.error('orderController.getAll error:', err)
    res.status(500).json({ msg: 'Внутрішня помилка сервера' })
  }
}

// GET /orders/my — замовлення користувача
exports.getMyOrder = async (req, res) => {
  try {
    const raws = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean()

    const orders = await Promise.all(
      raws.map(async o => {
        if (o.status === 'new') {
          const prods = await snapshotProducts(o.products)
          return { ...o, products: prods }
        }
        return o
      })
    )

    res.json(orders)
  } catch (err) {
    console.error('orderController.getMyOrder error:', err)
    res.status(500).json({ msg: 'Помилка отримання ваших замовлень' })
  }
}

// Build order lines for a NEW order strictly from the database.
// Never trusts price or name from the client. Returns { lines } or { error }.
async function buildNewOrderLines(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'Корзина порожня' }
  }
  if (items.length > MAX_LINES) {
    return { error: `Не більше ${MAX_LINES} позицій в одному замовленні` }
  }

  // Merge repeated products and validate each line
  const qtyById = new Map()
  for (const item of items) {
    const id = item && item.productId
    const qty = item && item.quantity
    if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
      return { error: 'Невірний товар у замовленні' }
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return { error: 'Невірна кількість товару' }
    }
    qtyById.set(id, (qtyById.get(id) || 0) + qty)
  }

  // trusted(): our own operator, allowed through sanitizeFilter
  const products = await Product.find({ _id: mongoose.trusted({ $in: [...qtyById.keys()] }) })
  const byId = new Map(products.map(p => [String(p._id), p]))

  const lines = []
  for (const [id, qty] of qtyById) {
    const prod = byId.get(id)
    if (!prod) {
      return { error: 'Деякі товари більше не доступні. Оновіть корзину.' }
    }
    // Price 0 is how the shop marks a product as out of stock
    if (!(Number(prod.price) > 0)) {
      return { error: `Товару "${prod.name}" немає в наявності` }
    }
    const min = prod.minOrder || 1
    if (qty < min) {
      return { error: `Мінімальна кількість для "${prod.name}": ${min}` }
    }
    if (qty > MAX_QTY) {
      return { error: 'Невірна кількість товару' }
    }
    lines.push({ productId: prod._id, name: prod.name, price: unitPrice(prod, qty), quantity: qty })
  }

  const total = round1(lines.reduce((s, l) => s + l.price * l.quantity, 0))
  if (total < MIN_ORDER_TOTAL) {
    return { error: `Мінімальна сума замовлення: ${MIN_ORDER_TOTAL} ₴` }
  }
  return { lines }
}

// POST /orders — створити або оновити активне замовлення
exports.create = async (req, res) => {
  try {
    const { lines: frozenProducts, error } = await buildNewOrderLines(req.body && req.body.products)
    if (error) return res.status(400).json({ msg: error })

    const user = await User.findById(req.user._id, 'surname phone street')
    if (!user) return res.status(404).json({ msg: 'Користувача не знайдено' })

    const userSnap = {
      userId: user._id,
      userName: user.surname,
      userPhone: user.phone,
      userStreet: user.street
    }

    let order = await Order.findOne({ userId: user._id, status: '___' })

    if (!order) {
      order = new Order({
        ...userSnap,
        products: frozenProducts,
        contact: user.phone,
        status: 'new'
      })
    } else {
      frozenProducts.forEach(item => {
        const existing = order.products.find(p =>
          p.productId.equals(item.productId)
        )
        if (existing) existing.quantity += item.quantity
        else order.products.push(item)
      })
      Object.assign(order, userSnap)
    }

    await order.save()
    res.json(order)
  } catch (err) {
    console.error('orderController.create error:', err)
    res.status(500).json({ msg: 'Внутрішня помилка сервера' })
  }
}

// PATCH /orders/:id — змінити статус
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const order = await Order.findById(id)
    if (!order) return res.status(404).json({ msg: 'Замовлення не знайдено' })

    // Дозаповнення інформації
    if (!order.userName || !order.userPhone || !order.userStreet) {
      const userSnap = await snapshotUser(order.userId)
      Object.assign(order, userSnap)
    }

    // Заморожуємо товари при переході в "processing"
    if (status === 'processing') {
      order.products = await snapshotProducts(order.products)
    }

    order.status = status
    await order.save()

    res.json(order)
  } catch (err) {
    console.error('orderController.updateStatus error:', err)
    res.status(500).json({ msg: 'Помилка оновлення статусу' })
  }
}

// DELETE /orders/:id
exports.remove = async (req, res) => {
  try {
    await Order.findByIdAndDelete(req.params.id)
    res.json({ msg: 'Замовлення видалено' })
  } catch (err) {
    console.error('orderController.remove error:', err)
    res.status(500).json({ msg: 'Помилка видалення замовлення' })
  }
}

// DELETE /orders/:orderId/products/:productId
exports.removeProduct = async (req, res) => {
  try {
    const { orderId, productId } = req.params
    const order = await Order.findById(orderId)
    if (!order) return res.status(404).json({ msg: 'Замовлення не знайдено' })

    order.products = order.products.filter(
      p => !p.productId.equals(productId)
    )
    await order.save()
    res.json(order)
  } catch (err) {
    console.error('orderController.removeProduct error:', err)
    res.status(500).json({ msg: 'Помилка видалення товару з замовлення' })
  }
}
