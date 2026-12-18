// Ukrainian phone numbers, the same rules as frontend/src/utils/phone.js.
// Stored as +380XXXXXXXXX: 9 digits after +380, the first not 0.

function localDigits(input) {
  let d = String(input ?? '').replace(/\D/g, '')
  if (d.startsWith('380')) d = d.slice(3)
  else if (d.startsWith('80') && d.length === 11) d = d.slice(2)
  else if (d.startsWith('0')) d = d.slice(1)
  return d
}

// Canonical +380XXXXXXXXX, or null when it is not a full Ukrainian number
function normalizePhone(input) {
  const d = localDigits(input)
  return /^[1-9]\d{8}$/.test(d) ? '+380' + d : null
}

module.exports = { normalizePhone }
