// Ukrainian phone numbers, the same rules as backend/api/src/utils/phone.js.
// Stored and sent as +380XXXXXXXXX: 9 digits after +380 (a leading 0 is allowed for now).

// The 9 digits after +380 from whatever was typed or pasted:
// "+380 50 123 45 67", "380501234567", "0501234567", "(050) 123-45-67", "50 123 45 67"
export function localDigits(input) {
  let d = String(input ?? '').replace(/\D/g, '')
  // A prefix is stripped only when the text is longer than 9 digits, so a
  // number that itself starts with 0 (allowed for now) is kept as typed
  if (d.length > 9) {
    if (d.startsWith('380')) d = d.slice(3)
    else if (d.startsWith('80') && d.length === 11) d = d.slice(2)
    else if (d.startsWith('0') && d.length === 10) d = d.slice(1)
  }
  return d.slice(0, 9)
}

export const isValidLocal = d => /^\d{9}$/.test(d)

// Canonical form for the API, or null when the number is not complete
export function normalizePhone(input) {
  const d = localDigits(input)
  return isValidLocal(d) ? '+380' + d : null
}

// "+380 50 123 45 67", grouped as it is read aloud
export function formatPhone(d) {
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean)
  return ['+380', ...parts].join(' ')
}
