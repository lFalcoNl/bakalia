// Ukrainian phone numbers, the same rules as frontend/src/utils/phone.js.
// Stored as +380XXXXXXXXX: 9 digits after +380 (a leading 0 is allowed for now).

function localDigits(input) {
  let d = String(input ?? '').replace(/\D/g, '')
  // A prefix is stripped only when the text is longer than 9 digits, so a
  // number that itself starts with 0 (allowed for now) is kept as typed
  if (d.length > 9) {
    if (d.startsWith('380')) d = d.slice(3)
    else if (d.startsWith('80') && d.length === 11) d = d.slice(2)
    else if (d.startsWith('0') && d.length === 10) d = d.slice(1)
  }
  return d
}

// Canonical +380XXXXXXXXX, or null when it is not a full Ukrainian number
function normalizePhone(input) {
  const d = localDigits(input)
  return /^\d{9}$/.test(d) ? '+380' + d : null
}

module.exports = { normalizePhone }
