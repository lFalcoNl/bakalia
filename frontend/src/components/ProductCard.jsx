import React, { useState, useContext, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { AuthContext } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useNotification } from '../context/NotificationContext'
import CollapsibleText from './CollapsibleText'
import { FiShoppingBag, FiRotateCw, FiCheck, FiX } from 'react-icons/fi'
import { Stepper, spring } from './ui'
import { imgProps, imgUrl } from '../utils/img'
import { hasBulkPrice as hasBulk, bulkApplies, unitPrice, lineTotal, roundMoney, formatMoney, clampQty, MAX_QTY } from '../utils/pricing'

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
  // Bumps on every successful add/update to play the button confirmation
  const [saved, setSaved] = useState(0)
  const [showSaved, setShowSaved] = useState(false)
  // Last action done from this card: 'add' | 'upd' | null (in cart from before)
  const [savedKind, setSavedKind] = useState(null)
  const mounted = React.useRef(false)
  useEffect(() => { mounted.current = true }, [])
  useEffect(() => {
    if (!saved) return
    setShowSaved(true)
    const t = setTimeout(() => setShowSaved(false), 1300)
    return () => clearTimeout(t)
  }, [saved])

  // ---------- BULK LOGIC (UNCHANGED) ----------
  // Same pricing rule as the cart and the server (utils/pricing.js)
  const hasBulkPrice = hasBulk(product)
  const safeQty = quantity === '' ? 0 : quantity
  const isBulkActive = bulkApplies(product, safeQty)
  const displayPrice = unitPrice(product, safeQty)

  // ---------- SYNC ----------
  useEffect(() => {
    setQuantity(existing?.quantity ?? minOrder)
  }, [existing?.quantity, minOrder])

  // In cart with exactly this quantity: nothing to update
  const inSync = !!existing && safeQty === existing.quantity

  const changeQty = delta =>
    setQuantity(prev => clampQty((prev || 0) + delta, minOrder))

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

    if (inSync) return
    setSavedKind(existing ? 'upd' : 'add')
    if (existing) {
      updateItem(product._id, safeQty)
      addNotification('Кількість оновлено')
    } else {
      addItem(product, safeQty)
      addNotification('Товар додано до кошика')
    }
    setSaved(n => n + 1)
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
  const lineSum = lineTotal(displayPrice, safeQty)
  // Money saved on this quantity once the lower price applies
  const savings = isBulkActive
    ? roundMoney(lineTotal(product.price, safeQty) - lineTotal(product.wholesalePrice, safeQty))
    : 0

  // One tap on the lower price sets the quantity that unlocks it
  const pickTier = qty => setQuantity(clampQty(qty, minOrder))

  // Prices: two equal columns on one line. Current price left (green, biggest),
  // lower price right (red, green once it applies). No panels, no bars.
  // Both prices share one size, picked so the longest one fits the column
  const leftText = hasBulkPrice ? (isBulkActive ? `−${formatMoney(savings)}` : formatMoney(product.wholesalePrice)) : ''
  const rightText = formatMoney(displayPrice)
  const longest = Math.max(leftText.length, rightText.length, hasBulkPrice ? 0 : rightText.length - 3)
  const sizes = isTile ? ['text-[38px]', 'text-[30px]', 'text-[24px]', 'text-[20px]'] : ['text-[30px]', 'text-[25px]', 'text-[21px]', 'text-[18px]']
  const bigSize = sizes[longest <= 5 ? 0 : longest <= 7 ? 1 : longest <= 9 ? 2 : 3]
  const lowSize = bigSize
  const numRow = isTile ? 'h-[38px]' : 'h-[30px]'
  const bulkProgress = hasBulkPrice ? Math.min(1, safeQty / product.wholesaleMinQty) : 0
  const remainingToBulk = hasBulkPrice ? Math.max(product.wholesaleMinQty - safeQty, 0) : 0

  const priceBlock = (
    <div>
    {outOfStock ? (
      <div className="flex items-center justify-center" style={{ height: `calc(${numRow.slice(3, -1)} + 24px)` }}>
        <span className="inline-flex h-8 items-center px-3 rounded-full bg-fill text-subhead font-semibold text-label-secondary">
          Немає в наявності
        </span>
      </div>
    ) : (
    <div className="flex items-stretch">
      {hasBulkPrice && (
        <button
          type="button"
          onClick={() => !isBulkActive && pickTier(product.wholesaleMinQty)}
          aria-label={isBulkActive
            ? `Нижча ціна діє, економія ${formatMoney(savings)} ₴`
            : `Встановити ${product.wholesaleMinQty} шт за ціною ${formatMoney(product.wholesalePrice)} ₴`}
          className="flex-1 min-w-0 pr-4 flex flex-col items-start text-left active:opacity-60 transition-opacity"
        >
          <span className={`flex items-end ${numRow}`}>
            <span className={`font-bold tabular leading-none tracking-tight whitespace-nowrap transition-colors duration-300 ${isBulkActive ? 'text-tint' : 'text-sys-red'} ${lowSize}`}>
              {leftText}<span className="text-[0.6em] ml-0.5">₴</span>
            </span>
          </span>
          <span className={`mt-1.5 h-[18px] flex items-center gap-1 text-footnote font-semibold tabular transition-colors duration-300 ${isBulkActive ? 'text-tint' : 'text-sys-red'}`}>
            {isBulkActive ? <><FiCheck size={13} strokeWidth={3} /> економія</> : <>від {product.wholesaleMinQty} шт</>}
          </span>
        </button>
      )}
      <div className={`flex-1 min-w-0 flex flex-col ${hasBulkPrice ? 'pl-4 border-l border-black/[0.08]' : ''} items-end text-right`}>
        <div className={`flex items-end ${numRow}`}>
          <motion.span
            key={displayPrice}
            initial={{ opacity: 0.4, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={spring}
            className={`font-bold tabular leading-none tracking-tight whitespace-nowrap text-tint ${bigSize}`}
            style={{ transformOrigin: 'right bottom' }}
          >
            {rightText}<span className="text-[0.6em] ml-0.5">₴</span>
          </motion.span>
        </div>
        {/* The old price sits on this line, so the big price always has room */}
        <p className="mt-1.5 h-[18px] flex items-center gap-1.5 text-footnote text-label-secondary whitespace-nowrap">
          {isBulkActive && <span className="line-through text-label-tertiary tabular">{formatMoney(product.price)} ₴</span>}
          за шт
        </p>
      </div>

    </div>
    )}

    {/* Filling bar towards the lower price */}
    {(hasBulkPrice || isTile) && (
      <div className={`${isTile ? 'mt-3.5' : 'mt-2.5'} ${hasBulkPrice && !outOfStock ? '' : 'invisible'}`} aria-hidden={!hasBulkPrice || outOfStock || undefined}>
        <div className={`rounded-full overflow-hidden transition-colors duration-300 ${isTile ? 'h-2' : 'h-1.5'} ${isBulkActive ? 'bg-[rgba(30,107,58,0.15)]' : 'bg-[rgba(255,59,48,0.14)]'}`}>
          <motion.div
            className={`h-full rounded-full transition-colors duration-300 ${isBulkActive ? 'bg-tint' : 'bg-sys-red'}`}
            initial={false}
            animate={{ width: `${Math.max(bulkProgress, 0.03) * 100}%` }}
            transition={{ type: 'spring', stiffness: 200, damping: 28 }}
          />
        </div>
        <p className={`mt-1.5 flex items-center gap-1 text-footnote font-semibold tabular transition-colors duration-300 ${isBulkActive ? 'text-tint' : 'text-sys-red'}`}>
          {isBulkActive
            ? <><FiCheck size={13} strokeWidth={3} /> Нижча ціна від {product.wholesaleMinQty} шт діє</>
            : <>Ще {remainingToBulk} шт до ціни {formatMoney(product.wholesalePrice)} ₴</>}
        </p>
      </div>
    )}
    </div>
  )

  // Badge on the photo so the saving is visible while scrolling
  const discountBadge = hasBulkPrice && discountPct > 0 && !outOfStock && (
    <span className={`absolute top-2 right-2 inline-flex items-center h-7 px-2.5 rounded-full text-white text-footnote font-bold shadow tabular transition-colors duration-300 ${isBulkActive ? 'bg-tint' : 'bg-sys-red'}`}>
      −{discountPct}%
    </span>
  )

  const label = outOfStock ? 'Недоступно'
    : !existing ? 'У кошик'
    : !inSync ? 'Оновити'
    : savedKind === 'upd' ? 'Оновлено'
    : savedKind === 'add' ? 'Додано'
    : 'В кошику'

  // Long totals step down so the row never overflows (e.g. 10 000 × 1 000 ₴)
  const totalText = `${formatMoney(lineSum)} ₴`
  const totalSize = totalText.length > 11 ? 'text-subhead' : totalText.length > 8 ? 'text-headline' : 'text-title3'

  const controls = (
    <div className="flex flex-col gap-3">
      {/* Row 1: quantity on the left, the line total on the right, one centre line */}
      <div className="flex items-center justify-between gap-3">
        <Stepper
          size={isTile ? 'lg' : 'md'}
          disabled={outOfStock}
          value={quantity}
          min={minOrder}
          onDecrement={() => changeQty(-1)}
          onIncrement={() => changeQty(1)}
          onChange={e => {
            const v = e.target.value
            if (v === '') setQuantity('')
            else if (/^\d+$/.test(v)) {
              if (+v > MAX_QTY) addNotification(`Максимум ${MAX_QTY} шт одного товару`)
              setQuantity(Math.min(+v, MAX_QTY))
            }
          }}
          onBlur={() => quantity === '' && setQuantity(minOrder)}
        />
        <div
          className={`min-w-0 text-right leading-none ${outOfStock || safeQty <= 0 ? 'invisible' : ''}`}
          aria-hidden={outOfStock || safeQty <= 0 || undefined}
        >
          <div className="text-caption text-label-secondary">Разом</div>
          <div className={`mt-1 ${totalSize} font-semibold tabular whitespace-nowrap ${isBulkActive ? 'text-tint' : 'text-label'}`}>
            {totalText}
          </div>
        </div>
      </div>

      {/* Row 2: one full-width action, single line */}
      <motion.button
        type="button"
        onClick={handleAddToCart}
        disabled={outOfStock}
        aria-label={outOfStock ? 'Немає в наявності' : !existing ? `Додати до кошика, ${totalText}` : inSync ? 'Кількість у кошику актуальна' : `Оновити кількість у кошику, ${totalText}`}
        aria-disabled={inSync || undefined}
        whileTap={outOfStock || inSync ? undefined : { scale: 0.97 }}
        transition={spring}
        className={`
          ${showSaved ? 'btn-bounce' : ''} relative overflow-hidden w-full ${isTile ? 'h-12 text-body' : 'h-10 text-subhead'} rounded-full inline-flex items-center justify-center px-4
          font-semibold transition-colors duration-200
          ${outOfStock
            ? 'bg-fill text-label-tertiary cursor-not-allowed'
            : inSync
              ? 'bg-tint-soft text-tint cursor-default'
              : 'bg-tint text-white hover:bg-tint-pressed'}
        `}
      >
        {/* Ripple from the centre on every successful press (CSS keyframes) */}
        {showSaved && (
          <span
            key={saved}
            aria-hidden
            className="btn-ripple absolute left-1/2 top-1/2 w-full aspect-square rounded-full pointer-events-none bg-tint/25"
          />
        )}
        <span
          key={label}
          className={`relative flex items-center gap-2 min-w-0 ${mounted.current ? 'label-pop' : ''}`}
        >
          {!outOfStock && (
            inSync ? <FiCheck size={isTile ? 18 : 15} strokeWidth={3} className="flex-shrink-0" />
            : existing ? <FiRotateCw size={isTile ? 16 : 14} strokeWidth={2.5} className="flex-shrink-0" />
            : <FiShoppingBag size={isTile ? 17 : 15} strokeWidth={2.5} className="flex-shrink-0" />
          )}
          <span className="truncate">{label}</span>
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
            className="relative w-full aspect-square bg-grouped overflow-hidden group"
          >
            <img
              {...imgProps(imgSrc, 400)}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-500 ease-ios-out group-hover:scale-[1.03]"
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
                {...imgProps(imgSrc, 96)}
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
            src={imgUrl(imgSrc, 1400)}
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
