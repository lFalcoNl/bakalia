// frontend/src/utils/passwordPolicy.js
// Same rules as backend/api/src/utils/passwordPolicy.js, plus a strength
// score for the meter. The server is the authority; this only gives feedback.

export const MIN_LENGTH = 8
export const MAX_LENGTH = 128


export function passwordRules(password) {
  const pw = password || ''
  return [
    { id: 'length', ok: pw.length >= MIN_LENGTH && pw.length <= MAX_LENGTH, label: `Щонайменше ${MIN_LENGTH} символів` },
    { id: 'letter', ok: /\p{L}/u.test(pw), label: 'Хоча б одна літера' },
    { id: 'digit', ok: /\d/.test(pw), label: 'Хоча б одна цифра' },
  ]
}

export const passwordIsValid = password =>
  passwordRules(password).every(r => r.ok)

// 0 = empty, 1 = weak, 2 = fair, 3 = good, 4 = strong
export function passwordScore(password) {
  const pw = password || ''
  if (!pw) return 0
  if (!passwordIsValid(pw)) return 1
  let points = 0
  if (pw.length >= 10) points++
  if (pw.length >= 14) points++
  const classes = [/[a-zа-яґєії]/u, /[A-ZА-ЯҐЄІЇ]/u, /\d/, /[^\p{L}\d]/u].filter(r => r.test(pw)).length
  if (classes >= 3) points++
  if (classes === 4) points++
  return Math.min(4, 2 + Math.floor(points / 2) + (points >= 3 ? 1 : 0))
}

export const strengthLabel = ['', 'Слабкий', 'Середній', 'Добрий', 'Надійний']
