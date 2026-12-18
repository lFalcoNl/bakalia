// backend/api/src/utils/passwordPolicy.js
// Password rules for new passwords (registration and reset requests).
// Kept identical to frontend/src/utils/passwordPolicy.js so the form shows
// the same rules the server enforces. Login is NOT checked against these,
// so existing users with older, shorter passwords can still sign in.

const MIN_LENGTH = 8
const MAX_LENGTH = 128


function rules(password) {
  const pw = typeof password === 'string' ? password : ''
  return [
    { id: 'length', ok: pw.length >= MIN_LENGTH && pw.length <= MAX_LENGTH, message: `Пароль має містити від ${MIN_LENGTH} до ${MAX_LENGTH} символів` },
    { id: 'letter', ok: /\p{L}/u.test(pw), message: 'Пароль має містити хоча б одну літеру' },
    { id: 'digit', ok: /\d/.test(pw), message: 'Пароль має містити хоча б одну цифру' },
  ]
}

// Returns null when the password is acceptable, otherwise the first problem.
function checkPassword(password) {
  const failed = rules(password).find(r => !r.ok)
  return failed ? failed.message : null
}

module.exports = { checkPassword, MIN_LENGTH, MAX_LENGTH }
