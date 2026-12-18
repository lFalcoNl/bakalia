// One pricing rule for the whole app. The frontend has the same file
// (frontend/src/utils/pricing.js); keep them identical.

// Money is kept in hryvnias with kopecks: always round to 2 decimals.
const roundMoney = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100

// A product has a usable lower price only if it is below the regular price
// and has a quantity threshold.
function hasBulkPrice(prod) {
  const price = Number(prod && prod.price)
  const wp = Number(prod && prod.wholesalePrice)
  const wq = Number(prod && prod.wholesaleMinQty)
  return wp > 0 && wp < price && wq > 0
}

const bulkApplies = (prod, qty) =>
  hasBulkPrice(prod) && Number(qty) >= Number(prod.wholesaleMinQty)

const unitPrice = (prod, qty) =>
  roundMoney(bulkApplies(prod, qty) ? prod.wholesalePrice : (Number(prod && prod.price) || 0))

const lineTotal = (unit, qty) => roundMoney(Number(unit) * Number(qty))

// Total = sum of the rounded line totals, so the lines always add up.
const sumLines = lines =>
  roundMoney(lines.reduce((s, l) => s + lineTotal(l.price, l.quantity), 0))

module.exports = { roundMoney, hasBulkPrice, bulkApplies, unitPrice, lineTotal, sumLines }
