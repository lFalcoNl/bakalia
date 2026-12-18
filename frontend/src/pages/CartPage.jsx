// frontend/src/pages/CartPage.jsx
import React, { useContext, useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCart } from '../context/CartContext'
import { AuthContext } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import api from '../api/api'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { FiTrash2, FiShoppingBag } from 'react-icons/fi'
import { useConfirm } from '../hooks/useConfirm.jsx'
import { PageHeader, Spinner, EmptyState, Button, IconButton, Stepper, Pill, Section, orderStatusTone, plural, spring, easeOut, listVariants, itemVariants } from '../components/ui'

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

  const round1 = n => Math.round(n * 10) / 10

const getUnitPrice = (product, quantity) => {
  if (
    product?.wholesalePrice &&
    product?.wholesaleMinQty &&
    quantity >= product.wholesaleMinQty
  ) {
    return product.wholesalePrice
  }
  return product.price
}
  const isWholesaleActive = (product, quantity) =>
    product?.wholesalePrice &&
    product?.wholesaleMinQty &&
    quantity >= product.wholesaleMinQty


  const computeOrderTotal = order =>
    round1(
      order.products.reduce((sum, p) => {
        const unit =
          p.price ??
          getUnitPrice(p.productId ?? p, p.quantity)
        return sum + unit * p.quantity
      }, 0)
    )

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true)
    try {
      const resp = await api.get('/orders/my')
      const data = Array.isArray(resp.data)
        ? resp.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        : []
      setOrders(data)
    } catch {
      addNotification('Не вдалося завантажити історію замовлень')
    } finally {
      setOrdersLoading(false)
    }
  }, [addNotification])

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
      addNotification('Ваша корзина порожня')
      return
    }
    if (round1(totalPrice) < 2000) {
      addNotification('Мінімальна сума замовлення — 2000 ₴')
      return
    }
    for (const { product, quantity } of cart) {
      const min = product.minOrder || 1
      if (quantity < min) {
        addNotification(`Мінімальна кількість для "${product.name}" — ${min}`)
        return
      }
    }

    setLoading(true)
    try {
      await api.post('/orders', {
        products: cart.map(({ product, quantity }) => ({
          productId: product._id,
          quantity,
          price: round1(getUnitPrice(product, quantity))
        }))
      })

      addNotification('Замовлення успішно створено')
      clearCart()
      await fetchOrders()
    } catch {
      addNotification('Не вдалося оформити замовлення')
    } finally {
      setLoading(false)
    }
  }

  const changeQty = (productId, currentQty, minOrder = 1, delta) => {
    const next = currentQty + delta
    if (next < minOrder) {
      addNotification(`Мінімальна кількість — ${minOrder}`)
      return
    }
    updateItem(productId, next)
  }

  const handleQtyBlur = (productId, minOrder = 1) => {
    let next = parseInt(qtyInputs[productId], 10) || 0
    if (next < minOrder) {
      addNotification(`Мінімальна кількість — ${minOrder}`)
      next = minOrder
    }
    updateItem(productId, next)
    setQtyInputs(prev => ({ ...prev, [productId]: next }))
  }

  const clearAll = async () => {
    const confirmed = await confirm('Очистити корзину?', 'Підтвердження')
    if (confirmed) clearCart()
  }



  const MIN_TOTAL = 2000
  const progress = Math.min(1, totalPrice / MIN_TOTAL)
  const belowMin = round1(totalPrice) < MIN_TOTAL

  // Price cell: same wholesale rules as before, Apple-style presentation
  const renderPrice = (product, quantity, unit) => (
    <div className="leading-tight">
      {isWholesaleActive(product, quantity) ? (
        <>
          <span className="text-subhead font-semibold text-tint tabular">{unit} ₴</span>
          <span className="ml-1.5 text-footnote line-through text-label-tertiary tabular">{product.price} ₴</span>
          <div className="text-caption text-tint">Нижча ціна</div>
        </>
      ) : (
        <>
          <span className="text-subhead text-label tabular">{product.price} ₴</span>
          <div className="text-caption text-gold">
            {product.wholesalePrice && product.wholesaleMinQty
              ? `Нижча ціна від ${product.wholesaleMinQty} шт`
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
          text="Додайте товари з каталогу, і вони з’являться тут."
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
                const unit = round1(getUnitPrice(product, quantity))
                const line = round1(unit * quantity)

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
                        src={product.image || '/images/categories/nophoto.png'}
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
                          const confirmed = await confirm('Видалити товар з корзини?', 'Підтвердження')
                          if (confirmed) removeItem(id)
                        }}
                      >
                        <FiTrash2 size={17} />
                      </IconButton>

                      <div className="col-span-2 sm:col-span-1 flex items-center justify-between sm:justify-end gap-4">
                        <Stepper
                          size="sm"
                          min={product.minOrder || 1}
                          value={qtyInputs[id] ?? quantity}
                          onChange={e => {
                            const v = e.target.value.replace(/\D/g, '')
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
                          className="min-w-[84px] text-right text-headline tabular"
                        >
                          {line} ₴
                        </motion.span>
                      </div>
                    </div>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </motion.ul>

          {/* Summary & Actions: sticky above the tab bar on phones, side panel on desktop */}
          <motion.aside
            className="sticky z-30 mt-4 lg:mt-0 bottom-[calc(64px+env(safe-area-inset-bottom))] lg:top-20 lg:bottom-auto"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={easeOut}
          >
            <div className="rounded-3xl material-thick shadow-lift lg:shadow-card p-4 sm:p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-subhead text-label-secondary">Всього</span>
                <motion.span
                  key={round1(totalPrice)}
                  initial={{ opacity: 0.4, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={spring}
                  className="text-title2 tabular text-label"
                >
                  {round1(totalPrice)} ₴
                </motion.span>
              </div>

              {/* Progress to the 2000 ₴ minimum */}
              <div className="mt-3">
                <div className="h-1.5 rounded-full bg-fill overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={MIN_TOTAL} aria-valuenow={round1(totalPrice)}>
                  <motion.div
                    className={`h-full rounded-full ${belowMin ? 'bg-secondary' : 'bg-tint'}`}
                    initial={false}
                    animate={{ width: `${progress * 100}%` }}
                    transition={spring}
                  />
                </div>
                <p className={`mt-2 text-footnote ${belowMin ? 'text-label-secondary' : 'text-tint'}`}>
                  {belowMin
                    ? <>Мінімальне замовлення 2000 ₴. Додайте ще <span className="font-semibold tabular text-label">{round1(2000 - totalPrice)} ₴</span>.</>
                    : 'Мінімальну суму досягнуто'}
                </p>
              </div>

              <div className="mt-4 flex gap-2 lg:flex-col">
                <Button
                  size="lg"
                  onClick={handleConfirm}
                  disabled={loading || belowMin}
                  className="flex-1 lg:flex-none lg:w-full"
                >
                  {loading ? 'Оформляємо…' : 'Оформити замовлення'}
                </Button>
                <Button
                  size="lg"
                  variant="gray"
                  onClick={clearAll}
                  className="lg:w-full px-4"
                  aria-label="Очистити корзину"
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
                      const unit = round1(p.price ?? prod.price ?? 0)
                      const line = round1(unit * p.quantity)
                      return (
                        <li key={i} className="flex justify-between items-start gap-3 py-2.5 [&+&]:hairline-t">
                          <span className="flex-1 min-w-0 break-words text-subhead text-label">
                            {p.name ?? prod.name} <span className="text-label-secondary tabular">× {p.quantity}</span>
                          </span>
                          <div className="text-right flex-shrink-0">
                            <div className="text-subhead font-medium tabular">{line} ₴</div>
                            <div className="text-caption text-label-secondary tabular">
                              {p.quantity} × {unit} ₴
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                  <footer className="px-4 py-3 bg-grouped/60 flex justify-between items-baseline hairline-t">
                    <span className="text-subhead text-label-secondary">Сума</span>
                    <span className="text-headline tabular">{total} ₴</span>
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
