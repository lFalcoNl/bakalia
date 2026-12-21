const jwt = require('jsonwebtoken')
const User = require('../models/User')

module.exports = async (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization
  if (!authHeader) {
    console.error('Auth middleware: No Authorization header')
    return res.status(401).json({ msg: 'Немає токена' })
  }

  const [scheme, token] = authHeader.split(' ')
  if (scheme !== 'Bearer' || !token) {
    console.error('Auth middleware: Invalid auth header format')
    return res.status(401).json({ msg: 'Невірний формат токена' })
  }

  // 1) Розбираємо та валідуємо JWT
  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch (err) {
    console.error('Auth middleware: Invalid token', err.message)
    return res.status(401).json({ msg: 'Сесія закінчилась. Увійдіть ще раз.' })
  }

  try {
    // 2) Шукаємо користувача в БД — якщо його видалили, токен стає недійсним
    const user = await User.findById(decoded.id)
    if (!user) {
      console.error('Auth middleware: User not found')
      return res.status(401).json({ msg: 'Токен більше не дійсний' })
    }

    // 3) Підставляємо повний об’єкт user у req
    req.user = user
    next()
  } catch (err) {
    // The token is fine but the user could not be read: not a reason to sign out
    console.error('Auth middleware: user lookup failed', err)
    return res.status(503).json({ msg: 'База даних тимчасово недоступна. Спробуйте за хвилину.' })
  }
}
