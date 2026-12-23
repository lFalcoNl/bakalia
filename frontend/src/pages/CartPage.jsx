// frontend/src/pages/CartPage.jsx
import { imgProps } from '../utils/img'
import React, { useContext, useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCart } from '../context/CartContext'
import { AuthContext } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import api from '../api/api'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { FiTrash2, FiShoppingBag, FiCheck } from 'react-icons/fi'
import { useConfirm } from '../hooks/useConfirm.jsx'
import { unitPrice, bulkApplies, hasBulkPrice, lineTotal, sumLines, roundMoney, formatMoney, MAX_QTY } from '../utils/pricing'

const MIN_TOTAL = 2000 // ₴, same rule as the server
import { PageHeader, Spinner, EmptyState, Button, IconButton, Stepper, Pill, Section, orderStatusTone, plural, spring, easeOut, listVariants, itemVariants } from '../components/ui'
import { errorText, errorReason } from '../utils/errorText'

export default function CartPage() {
  const { cart, updateItem, removeItem, clearCart, totalPrice } = useCart()
  const { user } = useContext(AuthContext)
  const { addNotification } = useNotification()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [cartLoading, setCartLoading] = useState(true)
  const [qtyInputs, setQtyInputs] = useState({})


  const statusLabels = { new: 'Нове', processing: 'В обробці', done: 'Виконано' }
  const [confirm, ConfirmUI] = useConfirm()
  // Initialize qtyInputs when cart changes
  useEffect(() => {
    const init = {}
    cart.forEach(i => {
      const id = i.product?._id ?? i.productId?._id
      init[id] = i.quantity
    })
    setQtyInputs(init)
  }, [cart])

  const getUnitPrice = (product, quantity) => unitPrice(product, quantity)
  const isWholesaleActive = (product, quantity) => bulkApplies(product, quantity)

  const computeOrderTotal = order =>
    sumLines(order.products.map(p => ({
      price: p.price ?? getUnitPrice(p.productId ?? p, p.quantity),
      quantity: p.quantity
    })))

  const [historyError, setHistoryError] = useState(null)
  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true)
    setHistoryError(null)
    try {
      const resp = await api.get('/orders/my')
      const data = Array.isArray(resp.data)
        ? resp.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        : []
      setOrders(data)
    } catch (err) {
      setHistoryError(errorReason(err))
    } finally {
      setOrdersLoading(false)
    }
  }, [])

  useEffect(() => { fetchOrders() }, [fetchOrders])
  useEffect(() => {
    const t = setTimeout(() => setCartLoading(false), 0)
    return () => clearTimeout(t)
  }, [])

  const handleConfirm = async () => {
    if (!user) {
      addNotification('Будь ласка, зареєструйтесь для оформлення')
      navigate('/register', { replace: true })
      return
    }
    if (!cart.length) {
      addNotification('Ваш кошик порожній')
      return
    }
    if (totalPrice < MIN_TOTAL) {
      addNotification(`Мінімальна сума замовлення: ${formatMoney(MIN_TOTAL)} ₴`)
      return
    }
    for (const { product, quantity } of cart) {
      const min = product.minOrder || 1
      if (quantity < min) {
        addNotification(`Мінімальна кількість для "${product.name}": ${min}`)
        return
      }
    }

    setLoading(true)
    try {
      await api.post('/orders', {
        products: cart.map(({ product, quantity }) => ({
          productId: product._id,
          quantity
        }))
      })

      addNotification('Замовлення успішно створено')
      clearCart()
      await fetchOrders()
    } catch (err) {
      addNotification(errorText(err, 'Не вдалося оформити замовлення'))
    } finally {
      setLoading(false)
    }
  }

  const changeQty = (productId, currentQty, minOrder = 1, delta) => {
    const next = currentQty + delta
    if (next < minOrder) {
      addNotification(`Мінімальна кількість: ${minOrder}`)
      return
    }
    if (next > MAX_QTY) {
      addNotification(`Максимум ${MAX_QTY} шт одного товару`)
      return
    }
    updateItem(productId, next)
  }

  const handleQtyBlur = (productId, minOrder = 1) => {
    let next = parseInt(qtyInputs[productId], 10) || 0
    if (next < minOrder) {
      addNotification(`Мінімальна кількість: ${minOrder}`)
      next = minOrder
    }
    if (next > MAX_QTY) {
      addNotification(`Максимум ${MAX_QTY} шт одного товару`)
      next = MAX_QTY
    }
    updateItem(productId, next)
    setQtyInputs(prev => ({ ...prev, [productId]: next }))
  }

  const clearAll = async () => {
    const confirmed = await confirm({
      title: 'Очистити кошик?',
      photos: cart.map(item => (item.product ?? item.productId)?.image),
      subject: cart.length === 1
        ? (cart[0].product ?? cart[0].productId)?.name
        : `${cart.length} ${plural(cart.length, 'товар', 'товари', 'товарів')}`,
      detail: `${formatMoney(totalPrice)} ₴`,
      confirmLabel: 'Очистити',
    })
    if (confirmed) clearCart()
  }



  const progress = Math.min(1, totalPrice / MIN_TOTAL)
  const totalSaving = roundMoney(cart.reduce((s, item) => {
    const product = item.product ?? item.productId
    if (!product || !isWholesaleActive(product, item.quantity)) return s
    return s + lineTotal(product.price, item.quantity) - lineTotal(getUnitPrice(product, item.quantity), item.quantity)
  }, 0))
  const belowMin = totalPrice < MIN_TOTAL

  // Price cell: same wholesale rules as before, Apple-style presentation
  const renderPrice = (product, quantity, unit) => (
    <div className="leading-tight">
      {isWholesaleActive(product, quantity) ? (
        <>
          <span className="text-subhead font-semibold text-tint tabular">{formatMoney(unit)} ₴</span>
          <span className="ml-1.5 text-footnote line-through text-label-tertiary tabular">{formatMoney(product.price)} ₴</span>
          <span className="text-footnote text-label-secondary"> за шт</span>
        </>
      ) : (
        <>
          <span className="text-subhead font-semibold text-label tabular">{formatMoney(unit)} ₴</span>
          <span className="text-footnote text-label-secondary"> за шт</span>
          <div className="text-footnote font-semibold text-sys-red tabular">
            {hasBulkPrice(product)
              ? `${formatMoney(product.wholesalePrice)} ₴ від ${product.wholesaleMinQty} шт`
              : '\u00A0'}
          </div>
        </>
      )}
    </div>
  )

  return (
    <div className="w-full">
      <PageHeader
        back
        title="Кошик"
        subtitle={cart.length ? `${cart.length} ${plural(cart.length, 'товар', 'товари', 'товарів')}` : undefined}
      />

      {/* Cart Loading / Empty */}
      {cartLoading ? (
        <Spinner className="py-20" label="Завантаження товарів" />
      ) : !cart.length ? (
        <EmptyState
          icon={<FiShoppingBag size={44} strokeWidth={1.5} />}
          title="Кошик порожній"
        >
          <Button variant="tinted" onClick={() => navigate('/')}>До каталогу</Button>
        </EmptyState>
      ) : (
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6 lg:items-start">
          {/* Items */}
          <motion.ul
            className="surface shadow-card overflow-hidden"
            initial="hidden" animate="visible" variants={listVariants}
          >
            <AnimatePresence initial={false}>
              {cart.map(item => {
                const product = item.product ?? item.productId
                const id = product._id
                const quantity = item.quantity
                const unit = getUnitPrice(product, quantity)
                const line = lineTotal(unit, quantity)

                return (
                  <motion.li
                    key={id}
                    layout
                    variants={itemVariants}
                    exit={{ opacity: 0, height: 0, transition: { duration: 0.25 } }}
                    className="relative [&+&]:hairline-t"
                  >
                    <div className="p-3 sm:p-4 grid grid-cols-[64px_minmax(0,1fr)_auto] sm:grid-cols-[72px_minmax(0,1fr)_auto_auto] gap-x-3 sm:gap-x-4 gap-y-3 items-center">
                      <img
                        {...imgProps(product.image || '/images/categories/nophoto.png', 72)}
                        decoding="async"
                        alt={product.name}
                        className="row-span-2 sm:row-span-1 w-16 h-16 sm:w-[72px] sm:h-[72px] object-cover rounded-xl bg-fill self-start sm:self-center"
                      />

                      <div className="min-w-0">
                        <p className="text-subhead sm:text-callout font-medium text-label break-words line-clamp-2">{product.name}</p>
                        <div className="mt-1">{renderPrice(product, quantity, unit)}</div>
                      </div>

                      <IconButton
                        label="Видалити товар"
                        tone="red"
                        size="sm"
                        className="self-start sm:self-center sm:order-last"
                        onClick={async () => {
                          const confirmed = await confirm({
                            title: 'Прибрати з кошика?',
                            photos: [product.image],
                            subject: product.name,
                            detail: `${quantity} шт, ${formatMoney(line)} ₴`,
                            confirmLabel: 'Прибрати',
                          })
                          if (confirmed) removeItem(id)
                        }}
                      >
                        <FiTrash2 size={17} />
                      </IconButton>

                      <div className="col-span-2 sm:col-span-1 flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-2 sm:gap-4">
                        <Stepper
                          size="sm"
                          min={product.minOrder || 1}
                          value={qtyInputs[id] ?? quantity}
                          onChange={e => {
                            const v = e.target.value.replace(/\D/g, '').slice(0, 5)
                            setQtyInputs(prev => ({ ...prev, [id]: v }))
                          }}
                          onBlur={() => handleQtyBlur(id, product.minOrder)}
                          onDecrement={() => changeQty(id, quantity, product.minOrder, -1)}
                          onIncrement={() => changeQty(id, quantity, product.minOrder, 1)}
                        />
                        <motion.span
                          key={line}
                          initial={{ opacity: 0.5 }}
                          animate={{ opacity: 1 }}
                          className="sm:min-w-[84px] text-right text-headline tabular whitespace-nowrap"
                        >
                          {formatMoney(line)} ₴
                        </motion.span>
                      </div>
                    </div>

                    {/* Lower price: filling bar, saving once reached, one tap to reach it */}
                    {hasBulkPrice(product) && (() => {
                      const active = isWholesaleActive(product, quantity)
                      const need = Math.max(product.wholesaleMinQty - quantity, 0)
                      const saving = active ? roundMoney(lineTotal(product.price, quantity) - line) : 0
                      return (
                        <div className="px-3 sm:px-4 pb-3 sm:pb-4 sm:pl-[104px] -mt-1">
                          <div className={`h-1.5 rounded-full overflow-hidden ${active ? 'bg-[rgba(30,107,58,0.15)]' : 'bg-[rgba(255,59,48,0.14)]'}`}>
                            <motion.div
                              className={`h-full rounded-full ${active ? 'bg-tint' : 'bg-sys-red'}`}
                              initial={false}
                              animate={{ width: `${Math.max(Math.min(1, quantity / product.wholesaleMinQty), 0.03) * 100}%` }}
                              transition={{ type: 'spring', stiffness: 200, damping: 28 }}
                            />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-3">
                            <span className={`flex items-center gap-1 text-footnote font-semibold tabular ${active ? 'text-tint' : 'text-sys-red'}`}>
                              {active
                                ? <><FiCheck size={13} strokeWidth={3} /> Нижча ціна діє, економія {formatMoney(saving)} ₴</>
                                : <>Ще {need} шт до ціни {formatMoney(product.wholesalePrice)} ₴</>}
                            </span>
                            {!active && (
                              <button
                                type="button"
                                onClick={() => updateItem(id, product.wholesaleMinQty)}
                                className="flex-shrink-0 h-8 px-3 rounded-full bg-[rgba(255,59,48,0.08)] text-footnote font-semibold text-sys-red tabular hover:bg-[rgba(255,59,48,0.14)] active:scale-95 transition"
                                aria-label={`Встановити ${product.wholesaleMinQty} шт за ціною ${formatMoney(product.wholesalePrice)} ₴`}
                              >
                                До {product.wholesaleMinQty} шт
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })()}
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </motion.ul>

          {/* Summary & Actions: sticky above the tab bar on phones, side panel on desktop */}
          <motion.aside
            className="sticky z-30 mt-4 lg:mt-0 bottom-[calc(var(--tabbar-clearance)-4px)] lg:top-[88px] lg:bottom-auto"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={easeOut}
          >
            <div className="rounded-3xl material-thick shadow-lift lg:shadow-card p-4 sm:p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-subhead text-label-secondary">Всього</span>
                <motion.span
                  key={totalPrice}
                  initial={{ opacity: 0.4, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={spring}
                  className="text-title2 tabular text-label"
                >
                  {formatMoney(totalPrice)} ₴
                </motion.span>
              </div>
              {totalSaving > 0 && (
                <p className="mt-0.5 flex items-center justify-end gap-1 text-footnote font-semibold text-tint tabular">
                  <FiCheck size={13} strokeWidth={3} /> Економія з нижчою ціною: {formatMoney(totalSaving)} ₴
                </p>
              )}

              {/* Progress to the 2000 ₴ minimum */}
              <div className="mt-3">
                <div className="h-1.5 rounded-full bg-fill overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={MIN_TOTAL} aria-valuenow={totalPrice}>
                  <motion.div
                    className={`h-full rounded-full ${belowMin ? 'bg-secondary' : 'bg-tint'}`}
                    initial={false}
                    animate={{ width: `${progress * 100}%` }}
                    transition={spring}
                  />
                </div>
                <p className={`mt-2 text-footnote ${belowMin ? 'text-label-secondary' : 'text-tint'}`}>
                  {belowMin
                    ? <>Мінімальне замовлення {formatMoney(MIN_TOTAL)} ₴. Додайте ще <span className="font-semibold tabular text-label">{formatMoney(MIN_TOTAL - totalPrice)} ₴</span>.</>
                    : 'Мінімальну суму досягнуто'}
                </p>
              </div>

              <div className="mt-4 flex gap-2 lg:flex-col">
                <Button
                  size="lg"
                  onClick={handleConfirm}
                  disabled={loading || belowMin}
                  className="flex-1 min-w-0 !px-2 lg:flex-none lg:w-full"
                >
                  {loading ? 'Оформляємо…' : 'Оформити замовлення'}
                </Button>
                <Button
                  size="lg"
                  variant="gray"
                  onClick={clearAll}
                  className="flex-shrink-0 lg:w-full !px-4"
                  aria-label="Очистити кошик"
                >
                  <FiTrash2 className="lg:hidden" size={18} />
                  <span className="hidden lg:inline">Очистити кошик</span>
                </Button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}

      {/* Order History */}
      <Section title="Історія замовлень" className="mt-12">
        {ordersLoading ? (
          <Spinner className="py-10" label="Завантаження історії" />
        ) : historyError ? (
          <div className="surface shadow-card px-4 py-6 text-center" role="alert">
            <p className="text-subhead text-label">Не вдалося завантажити історію замовлень</p>
            <p className="mt-1 text-subhead text-label-secondary">{historyError}</p>
            <button type="button" onClick={fetchOrders} className="mt-2 h-11 px-4 rounded-full text-subhead font-semibold text-tint hover:bg-tint-soft transition-colors">Спробувати ще раз</button>
          </div>
        ) : !orders.length ? (
          <p className="surface shadow-card px-4 py-6 text-subhead text-label-secondary text-center">Ви ще не робили замовлень</p>
        ) : (
          <motion.div className="space-y-3" initial="hidden" animate="visible" variants={listVariants}>
            {orders.map(order => {
              const total = computeOrderTotal(order)
              return (
                <motion.article
                  key={order._id}
                  className="surface shadow-card overflow-hidden"
                  variants={itemVariants}
                >
                  <header className="px-4 pt-4 pb-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-headline tabular">{dayjs(order.createdAt).format('DD.MM.YYYY, HH:mm')}</p>
                      <p className="text-caption text-label-tertiary truncate">№ {order._id}</p>
                    </div>
                    <Pill tone={orderStatusTone[order.status] || 'gray'}>{statusLabels[order.status]}</Pill>
                  </header>
                  <ul className="mx-4 hairline-t">
                    {order.products.map((p, i) => {
                      const prod = p.productId ?? p
                      const unit = roundMoney(p.price ?? prod.price ?? 0)
                      const line = lineTotal(unit, p.quantity)
                      return (
                        <li key={i} className="flex justify-between items-start gap-3 py-2.5 [&+&]:hairline-t">
                          <span className="flex-1 min-w-0 break-words text-subhead text-label">
                            {p.name ?? prod.name} <span className="text-label-secondary tabular">× {p.quantity}</span>
                          </span>
                          <div className="text-right flex-shrink-0">
                            <div className="text-subhead font-medium tabular">{formatMoney(line)} ₴</div>
                            <div className="text-caption text-label-secondary tabular">
                              {p.quantity} × {formatMoney(unit)} ₴
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                  <footer className="px-4 py-3 bg-grouped/60 flex justify-between items-baseline hairline-t">
                    <span className="text-subhead text-label-secondary">Сума</span>
                    <span className="text-headline tabular">{formatMoney(total)} ₴</span>
                  </footer>
                </motion.article>
              )
            })}
          </motion.div>
        )}
      </Section>
      {ConfirmUI}
    </div>
  )
}
