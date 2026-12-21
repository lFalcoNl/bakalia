// backend/api/src/controllers/authController.js
const User = require('../models/User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { checkPassword } = require('../utils/passwordPolicy')
const { normalizePhone } = require('../utils/phone')

// Find an account by phone: the cleaned-up +380XXXXXXXXX first, then the text
// exactly as typed, so accounts saved before phone checks existed still work.
async function findByPhone(raw) {
  const canonical = normalizePhone(raw)
  const user = canonical ? await User.findOne({ phone: canonical }) : null
  return user || (raw !== canonical ? User.findOne({ phone: raw }) : null)
}

// Only accept plain strings from the request body. Objects such as
// {"$regex": "..."} would otherwise be passed to MongoDB as query operators.
const str = v => (typeof v === 'string' ? v.trim() : null)
const MAX_FIELD = 200

// Compared against when the phone is not found, so that "no such user" takes
// as long as "wrong password" and response time does not reveal registered phones.
const DUMMY_HASH = bcrypt.hashSync('timing-equalizer-not-a-real-password', 10)

// Реєстрація
exports.register = async (req, res) => {
  const surname = str(req.body.surname)
  const street = str(req.body.street)
  const rawPhone = str(req.body.phone)
  const password = typeof req.body.password === 'string' ? req.body.password : null
  if (!surname || !street || !rawPhone || !password) {
    return res.status(400).json({ message: 'Всі поля обов’язкові' })
  }
  const phone = normalizePhone(rawPhone)
  if (!phone) {
    return res.status(400).json({ message: 'Невірний номер телефону. Формат: +380 XX XXX XX XX' })
  }
  if ([surname, street, phone].some(v => v.length > MAX_FIELD)) {
    return res.status(400).json({ message: 'Занадто довге значення' })
  }
  const passwordProblem = checkPassword(password)
  if (passwordProblem) {
    return res.status(400).json({ message: passwordProblem })
  }
  try {
    if (await User.findOne({ phone })) {
      return res.status(409).json({ message: 'Телефон уже використовується' })
    }
    const hash = await bcrypt.hash(password, 10)
    await new User({ surname, street, phone, password: hash }).save()
    return res
      .status(201)
      .json({ message: 'Зареєстровано. Очікуйте підтвердження адміністратора.' })
  } catch (err) {
    console.error('register error:', err)
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Телефон має бути унікальним' })
    }
    return res.status(500).json({ message: 'Внутрішня помилка сервера' })
  }
}

// Вхід
exports.login = async (req, res) => {
  const phone = str(req.body.phone)
  const password = typeof req.body.password === 'string' ? req.body.password : null
  if (!phone || !password) {
    return res.status(400).json({ message: 'Телефон і пароль обов’язкові' })
  }
  try {
    const user = await findByPhone(phone)
    // Always run one bcrypt comparison, and give the same answer for
    // "unknown phone" and "wrong password".
    const valid = await bcrypt.compare(password, user ? user.password : DUMMY_HASH)
    if (!user || !valid) {
      return res.status(400).json({ message: 'Невірний номер телефону або пароль' })
    }
    // Only someone who knows the password learns that the account is pending.
    if (!user.isApproved) {
      return res
        .status(403)
        .json({ message: 'Ваш акаунт ще не підтверджено адміністратором' })
    }
    const payload = {
      id: user._id,
      role: user.role,
      surname: user.surname,
      phone: user.phone
    }
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' })
    return res.json({ token, user: payload })
  } catch (err) {
    console.error('login error:', err)
    return res.status(500).json({ message: 'Внутрішня помилка сервера' })
  }
}

// Повернути поточного користувача
exports.me = async (req, res) => {
  const { _id, surname, street, phone, role, isApproved } = req.user
  res.json({ user: { _id, surname, street, phone, role, isApproved } })
}

// Запит на скидання пароля — користувач вводить телефон та двічі новий пароль
exports.forgotPassword = async (req, res) => {
  const phone = str(req.body.phone)
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : null
  const confirm = typeof req.body.confirm === 'string' ? req.body.confirm : null
  if (!phone || !newPassword || !confirm) {
    return res.status(400).json({ message: 'Телефон і обидва паролі обов’язкові' })
  }
  if (newPassword !== confirm) {
    return res.status(400).json({ message: 'Паролі не співпадають' })
  }
  const passwordProblem = checkPassword(newPassword)
  if (passwordProblem) {
    return res.status(400).json({ message: passwordProblem })
  }
  try {
    const user = await findByPhone(phone)
    if (user) {
      const hash = await bcrypt.hash(newPassword, 10)
      user.resetRequested = true
      user.resetHash = hash
      user.resetRequestedAt = new Date()
      await user.save()
    }
    // Повідомляємо завжди успішно, щоб не вказувати на наявність/відсутність номера
    return res.json({
      message:
        'Якщо номер зареєстровано, адмін отримає запит на скидання пароля.'
    })
  } catch (err) {
    console.error('forgotPassword error:', err)
    return res
      .status(500)
      .json({ message: 'Не вдалося обробити запит на скидання пароля' })
  }
}

// Адмін підтверджує скидання пароля
exports.approveReset = async (req, res) => {
  const { userId } = req.params
  try {
    const user = await User.findById(userId)
    if (!user || !user.resetRequested || !user.resetHash) {
      return res.status(404).json({ message: 'Активний запит не знайдено' })
    }
    user.password = user.resetHash
    user.resetRequested = false
    user.resetHash = undefined
    user.resetRequestedAt = undefined
    await user.save()
    return res.json({ message: 'Пароль успішно змінено' })
  } catch (err) {
    console.error('approveReset error:', err)
    return res
      .status(500)
      .json({ message: 'Не вдалося підтвердити скидання пароля' })
  }
}

// Адмін відхиляє запит на скидання
exports.rejectReset = async (req, res) => {
  const { userId } = req.params
  try {
    const user = await User.findById(userId)
    if (!user || !user.resetRequested) {
      return res.status(404).json({ message: 'Активний запит не знайдено' })
    }
    user.resetRequested = false
    user.resetHash = undefined
    user.resetRequestedAt = undefined
    await user.save()
    return res.json({ message: 'Запит на скидання пароля відхилено' })
  } catch (err) {
    console.error('rejectReset error:', err)
    return res
      .status(500)
      .json({ message: 'Не вдалося відхилити запит' })
  }
}
