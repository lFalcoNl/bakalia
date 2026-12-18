import React, { useState, useContext, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { AuthContext } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useNotification } from '../context/NotificationContext'
import CollapsibleText from './CollapsibleText'
import { FiShoppingBag, FiRotateCw, FiCheck, FiX } from 'react-icons/fi'
import { Stepper, spring } from './ui'

export default function ProductCard({ product }) {
  const minOrder = product.minOrder || 1
  const { user } = useContext(AuthContext)
  const { cart, addItem, updateItem } = useCart()
  const { addNotification } = useNotification()
  const imgSrc = product.image || '/images/categories/nophoto.png'
  const existing = cart.find(item => item.product._id === product._id)
  const initialQty = existing ? existing.quantity : minOrder

  const [quantity, setQuantity] = useState(initialQty)
  const [showZoomOverlay, setShowZoomOverlay] = useState(false)
  const [isZoomed, setIsZoomed] = useState(false)

  // ---------- BULK LOGIC (UNCHANGED) ----------
  const hasBulkPrice =
    typeof product.wholesalePrice === 'number' &&
    typeof product.wholesaleMinQty === 'number'

  const safeQty = quantity === '' ? 0 : quantity

  const isBulkActive =
    hasBulkPrice && safeQty >= product.wholesaleMinQty

  const remainingToBulk = hasBulkPrice
    ? Math.max(product.wholesaleMinQty - safeQty, 0)
    : 0

  const displayPrice = isBulkActive
    ? product.wholesalePrice
    : product.price

  // ---------- SYNC ----------
  useEffect(() => {
    setQuantity(existing?.quantity ?? minOrder)
  }, [existing?.quantity, minOrder])

  const changeQty = delta =>
    setQuantity(prev => Math.max(minOrder, (prev || 0) + delta))

  const handleAddToCart = () => {
    if (!user) {
      addNotification('Будь ласка, увійдіть для оформлення замовлення')
      return
    }
    if (safeQty < minOrder) {
      addNotification(`Мінімальна кількість — ${minOrder}`)
      return
    }

    if (existing) {
      updateItem(product._id, safeQty)
      addNotification('Кількість оновлено')
    } else {
      addItem(product, safeQty)
      addNotification('Товар додано до кошика')
    }
  }

  // ---------- ZOOM ----------
  const openZoom = () => {
    setShowZoomOverlay(true)
    setTimeout(() => setIsZoomed(true), 20)
  }
  const closeZoom = () => {
    setIsZoomed(false)
    setTimeout(() => setShowZoomOverlay(false), 300)
  }

  useEffect(() => {
    if (!showZoomOverlay) return
    const onKey = e => e.key === 'Escape' && closeZoom()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showZoomOverlay])

  const outOfStock = Number(displayPrice) === 0

  return (
    <>
      <article
        className={`
          relative h-full flex flex-col bg-white rounded-3xl p-3 sm:p-3.5
          shadow-card transition-[box-shadow] duration-300 ease-ios
          ${existing ? 'shadow-[0_0_0_1.5px_rgba(30,107,58,0.55),0_4px_16px_rgba(0,0,0,0.04)]' : ''}
        `}
      >
        {/* Phone: image left + text right. Tablet/desktop: stacked card. */}
        <div className="flex gap-3 sm:flex-col sm:gap-3 flex-1">
          {/* IMAGE */}
          <button
            type="button"
            onClick={openZoom}
            aria-label={`Збільшити фото: ${product.name}`}
            className="relative w-[104px] h-[104px] sm:w-full sm:h-auto sm:aspect-square flex-shrink-0 rounded-2xl overflow-hidden bg-fill group"
          >
            <img
              src={imgSrc}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-500 ease-ios-out group-hover:scale-[1.04]"
            />

            {/*  IN CART */}
            <AnimatePresence>
              {existing && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={spring}
                  className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 h-6 pl-1.5 pr-2 rounded-full bg-tint text-white text-caption font-semibold shadow"
                >
                  <FiCheck size={12} strokeWidth={3} />
                  <span className="hidden sm:inline">В кошику</span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          {/* TEXT + PRICE */}
          <div className="flex-1 min-w-0 flex flex-col">
            <CollapsibleText
              text={product.name}
              maxChars={80}
              lineHeight={21}
              className="text-subhead sm:text-callout font-medium text-label"
              moreLabel="Докладніше"
              lessLabel="Згорнути"
            />

            <div className="mt-auto pt-1">
              {outOfStock ? (
                /* OUT OF STOCK */
                <span className="inline-flex h-7 items-center px-2.5 rounded-full bg-fill text-footnote font-semibold text-label-secondary">
                  Немає в наявності
                </span>
              ) : (
                <>
                  {/* current price */}
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <motion.span
                      key={displayPrice}
                      initial={{ opacity: 0.4, y: -3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={spring}
                      className={`text-title2 tabular ${isBulkActive ? 'text-tint' : 'text-label'}`}
                    >
                      {displayPrice}
                      <span className="text-callout font-semibold ml-0.5">₴</span>
                    </motion.span>
                    {isBulkActive && (
                      <span className="text-footnote text-label-tertiary line-through tabular">{product.price} ₴</span>
                    )}
                  </div>

                  {/* lower (wholesale) price */}
                  {hasBulkPrice ? (
                    <p className={`mt-0.5 text-footnote tabular transition-colors duration-300 ${isBulkActive ? 'text-tint' : 'text-gold'}`}>
                      {isBulkActive ? (
                        <>Нижча ціна від {product.wholesaleMinQty} шт</>
                      ) : (
                        <>
                          {product.wholesalePrice} ₴ від {product.wholesaleMinQty} шт
                          {remainingToBulk > 0 && remainingToBulk < product.wholesaleMinQty && (
                            <span className="text-label-secondary"> · ще {remainingToBulk}</span>
                          )}
                        </>
                      )}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-footnote text-transparent select-none" aria-hidden="true">.</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* CONTROLS */}
        <div className="mt-3 flex items-center gap-2">
          <Stepper
            size="sm"
            value={quantity}
            min={minOrder}
            onDecrement={() => changeQty(-1)}
            onIncrement={() => changeQty(1)}
            onChange={e => {
              const v = e.target.value
              if (v === '') setQuantity('')
              else if (/^\d+$/.test(v)) setQuantity(+v)
            }}
            onBlur={() => quantity === '' && setQuantity(minOrder)}
          />

          <motion.button
            type="button"
            onClick={handleAddToCart}
            aria-label={existing ? 'Оновити кошик' : 'Додати до кошика'}
            whileTap={{ scale: 0.95 }}
            transition={spring}
            className={`
              flex-1 min-w-0 h-9 rounded-full inline-flex items-center justify-center gap-1.5
              text-subhead font-semibold transition-colors duration-200
              ${existing
                ? 'bg-tint-soft text-tint hover:bg-[rgba(30,107,58,0.16)]'
                : 'bg-tint text-white hover:bg-tint-pressed'}
            `}
          >
            {existing ? <FiRotateCw size={15} /> : <FiShoppingBag size={16} />}
            <span className="truncate">{existing ? 'Оновити' : 'У кошик'}</span>
          </motion.button>
        </div>
      </article>

      {/* ZOOM OVERLAY */}
      {showZoomOverlay && createPortal(
        <div
          className={`fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-10 transition-[opacity,backdrop-filter] duration-300 ease-ios
            ${isZoomed ? 'opacity-100 bg-black/75 backdrop-blur-md' : 'opacity-0 pointer-events-none bg-black/0'}
          `}
          onClick={closeZoom}
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
        >
          <img
            src={imgSrc}
            alt={product.name}
            className={`max-h-[80vh] max-w-full object-contain rounded-2xl shadow-2xl transition-transform duration-300 ease-ios-out ${isZoomed ? 'scale-100' : 'scale-90'}`}
          />
          <button
            type="button"
            onClick={closeZoom}
            aria-label="Закрити"
            className="absolute right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
            style={{ top: 'calc(env(safe-area-inset-top) + 16px)' }}
          >
            <FiX size={20} />
          </button>
          <p className={`absolute inset-x-0 bottom-0 px-6 text-center text-subhead text-white/85 transition-opacity duration-300 ${isZoomed ? 'opacity-100' : 'opacity-0'}`}
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
            {product.name}
          </p>
        </div>,
        document.body
      )}
    </>
  )
}
