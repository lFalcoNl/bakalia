import React, { useState, useContext, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { AuthContext } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useNotification } from '../context/NotificationContext'
import CollapsibleText from './CollapsibleText'
import { FiShoppingBag, FiRotateCw, FiCheck, FiX } from 'react-icons/fi'
import { Stepper, spring } from './ui'

export default function ProductCard({ product, layout = 'tile' }) {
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
    if (Number(product.price) === 0) {
      addNotification('Товару немає в наявності')
      return
    }
    if (safeQty < minOrder) {
      addNotification(`Мінімальна кількість: ${minOrder}`)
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

  const isTile = layout !== 'list'

  // In-cart badge on the photo
  const inCartBadge = (
    <AnimatePresence>
      {existing && (
        <motion.span
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={spring}
          className="absolute top-2 left-2 inline-flex items-center gap-1 h-7 pl-2 pr-2.5 rounded-full bg-tint text-white text-footnote font-semibold shadow"
        >
          <FiCheck size={13} strokeWidth={3} />
          {isTile && 'В кошику'}
        </motion.span>
      )}
    </AnimatePresence>
  )

  // ---------- PRICE PRESENTATION ----------
  const discountPct = hasBulkPrice && product.price > 0
    ? Math.round((1 - product.wholesalePrice / product.price) * 100)
    : 0
  const lineTotal = Math.round(Number(displayPrice) * safeQty * 100) / 100
  const bulkProgress = hasBulkPrice
    ? Math.min(1, safeQty / product.wholesaleMinQty)
    : 0

  // One tap on a price tier sets the quantity that unlocks it
  const pickTier = qty => setQuantity(Math.max(minOrder, qty))

  // Current price: right side, big and green. Shows the regular price struck
  // through once the lower price applies.
  const currentPrice = (
    <div className="text-right flex-shrink-0">
      <p className="text-caption text-label-secondary">Поточна ціна</p>
      <div className="flex items-baseline justify-end gap-1.5">
        {isBulkActive && (
          <span className="text-subhead text-label-tertiary line-through tabular">{product.price}</span>
        )}
        <motion.span
          key={displayPrice}
          initial={{ opacity: 0.4, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={spring}
          className={`font-bold tabular leading-none tracking-tight text-tint ${isTile ? 'text-[34px]' : 'text-[28px]'}`}
          style={{ transformOrigin: 'right bottom' }}
        >
          {displayPrice}
          <span className={`ml-0.5 ${isTile ? 'text-[20px]' : 'text-[16px]'}`}>₴</span>
        </motion.span>
      </div>
    </div>
  )

  // Lower price: left side, bold red (green once reached). Tap to set that quantity.
  const lowerPrice = hasBulkPrice && (
    <button
      type="button"
      onClick={() => !isBulkActive && pickTier(product.wholesaleMinQty)}
      aria-label={isBulkActive
        ? `Нижча ціна ${product.wholesalePrice} ₴ діє`
        : `Встановити ${product.wholesaleMinQty} шт за ціною ${product.wholesalePrice} ₴`}
      className="min-w-0 text-left -m-1.5 p-1.5 rounded-xl hover:bg-black/[0.03] active:bg-black/[0.05] transition-colors"
    >
      <p className="text-caption text-label-secondary">Нижча ціна</p>
      <p className="flex items-baseline gap-1.5 flex-wrap">
        <span className={`font-bold tabular leading-none transition-colors duration-300 ${isBulkActive ? 'text-tint' : 'text-sys-red'} ${isTile ? 'text-[26px]' : 'text-[22px]'}`}>
          {product.wholesalePrice}<span className="text-[0.65em] ml-0.5">₴</span>
        </span>
        <span className={`font-semibold text-label ${isTile ? 'text-subhead' : 'text-footnote'}`}>від {product.wholesaleMinQty} шт</span>
      </p>
    </button>
  )

  const bulkProgressRow = hasBulkPrice && (
    <div className="flex items-center gap-2.5">
      <div className={`flex-1 h-1 rounded-full overflow-hidden transition-colors duration-300 ${isBulkActive ? 'bg-[rgba(30,107,58,0.15)]' : 'bg-[rgba(255,59,48,0.15)]'}`}>
        <motion.div
          className={`h-full rounded-full transition-colors duration-300 ${isBulkActive ? 'bg-tint' : 'bg-sys-red'}`}
          initial={false}
          animate={{ width: `${bulkProgress * 100}%` }}
          transition={{ type: 'spring', stiffness: 220, damping: 30 }}
        />
      </div>
      <span className={`flex items-center gap-1 text-footnote font-semibold tabular transition-colors duration-300 ${isBulkActive ? 'text-tint' : 'text-sys-red'}`}>
        {isBulkActive
          ? <><FiCheck size={13} strokeWidth={3} /> Нижча ціна діє</>
          : <>ще {remainingToBulk} шт до {product.wholesalePrice} ₴</>}
      </span>
    </div>
  )

  const priceBlock = outOfStock ? (
    <span className="inline-flex h-8 items-center px-3 rounded-full bg-fill text-subhead font-semibold text-label-secondary">
      Немає в наявності
    </span>
  ) : (
    <div
      className={hasBulkPrice
        ? `rounded-2xl transition-colors duration-300 ${isTile ? 'p-3.5 space-y-3' : 'p-3 space-y-2.5'} ${isBulkActive ? 'bg-tint-soft' : 'bg-[rgba(255,59,48,0.06)]'}`
        : ''}
    >
      <div className="flex items-end justify-between gap-3">
        {lowerPrice || <span />}
        {currentPrice}
      </div>
      {bulkProgressRow}
    </div>
  )

  // Badge on the photo so the saving is visible while scrolling
  const discountBadge = hasBulkPrice && discountPct > 0 && !outOfStock && (
    <span className={`absolute top-2 right-2 inline-flex items-center h-7 px-2.5 rounded-full text-white text-footnote font-bold shadow tabular transition-colors duration-300 ${isBulkActive ? 'bg-tint' : 'bg-sys-red'}`}>
      −{discountPct}% від {product.wholesaleMinQty} шт
    </span>
  )

  const controls = (
    <div className="flex items-center gap-2">
      <Stepper
        size={isTile ? 'lg' : 'md'}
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
        disabled={outOfStock}
        aria-label={outOfStock ? 'Немає в наявності' : existing ? 'Оновити кошик' : 'Додати до кошика'}
        whileTap={outOfStock ? undefined : { scale: 0.95 }}
        transition={spring}
        className={`
          flex-1 min-w-0 ${isTile ? 'h-11 text-body' : 'h-10 text-subhead'} rounded-full inline-flex items-center justify-center gap-2
          font-semibold transition-colors duration-200
          ${outOfStock
            ? 'bg-fill text-label-tertiary cursor-not-allowed'
            : existing
              ? 'bg-tint-soft text-tint hover:bg-[rgba(30,107,58,0.16)]'
              : 'bg-tint text-white hover:bg-tint-pressed'}
        `}
      >
        {outOfStock ? null : existing ? <FiRotateCw size={isTile ? 17 : 15} /> : <FiShoppingBag size={isTile ? 18 : 16} />}
        <span className="min-w-0 flex flex-col items-start leading-tight">
          <span className="truncate max-w-full">{outOfStock ? 'Недоступно' : existing ? 'Оновити' : 'У кошик'}</span>
          {!outOfStock && safeQty > 0 && (
            <span className="text-caption font-medium tabular opacity-80 truncate max-w-full">{lineTotal} ₴</span>
          )}
        </span>
      </motion.button>
    </div>
  )

  const cardClass = `
    relative h-full flex flex-col bg-white rounded-3xl overflow-hidden
    shadow-card transition-[box-shadow] duration-300 ease-ios
    ${existing ? 'shadow-[0_0_0_2px_rgba(30,107,58,0.6),0_4px_16px_rgba(0,0,0,0.04)]' : ''}
  `

  return (
    <>
      {isTile ? (
        /* ---------- BIG TILE (default) ---------- */
        <article className={cardClass}>
          <button
            type="button"
            onClick={openZoom}
            aria-label={`Збільшити фото: ${product.name}`}
            className="relative w-full aspect-[4/3] bg-white group"
          >
            <img
              src={imgSrc}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-contain transition-transform duration-500 ease-ios-out group-hover:scale-[1.03]"
            />
            {inCartBadge}
            {discountBadge}
          </button>

          <div className="flex-1 flex flex-col gap-4 p-4 pt-3 hairline-t">
            <CollapsibleText
              text={product.name}
              maxChars={90}
              lineHeight={22}
              className="text-callout font-semibold text-label"
              moreLabel="Докладніше"
              reserveSpace={false}
              lessLabel="Згорнути"
            />
            <div className="mt-auto space-y-4">
              {priceBlock}
              {controls}
            </div>
          </div>
        </article>
      ) : (
        /* ---------- COMPACT LIST ---------- */
        <article className={`${cardClass} p-3`}>
          <div className="flex gap-3 flex-1">
            <button
              type="button"
              onClick={openZoom}
              aria-label={`Збільшити фото: ${product.name}`}
              className="relative w-[96px] h-[96px] flex-shrink-0 rounded-2xl overflow-hidden bg-fill group"
            >
              <img
                src={imgSrc}
                alt={product.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-500 ease-ios-out group-hover:scale-[1.04]"
              />
              {inCartBadge}
            </button>
            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <CollapsibleText
                text={product.name}
                maxChars={80}
                lineHeight={21}
                className="text-subhead font-semibold text-label"
                moreLabel="Докладніше"
              reserveSpace={false}
                lessLabel="Згорнути"
              />
              <div className="mt-auto">{priceBlock}</div>
            </div>
          </div>
          <div className="mt-3">{controls}</div>
        </article>
      )}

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
