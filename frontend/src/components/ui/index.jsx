// Shared UI building blocks, styled after Apple's Human Interface Guidelines.
// They hold no business logic: pages pass values and handlers in.
import React, { useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiChevronLeft, FiSearch, FiX, FiChevronUp, FiChevronDown } from 'react-icons/fi'

/* ---------------- Motion presets ---------------- */
// Springs close to UIKit's defaults: quick, no visible overshoot.
export const spring = { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 }
export const softSpring = { type: 'spring', stiffness: 260, damping: 30 }
export const easeOut = { duration: 0.32, ease: [0.22, 1, 0.36, 1] }

export const listVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.035, delayChildren: 0.02 } },
}
export const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: easeOut },
}

// For long lists (hundreds of products): only the first rows fade in one after
// another; the rest appear at once, so the list never takes seconds to show.
// Use longListVariants on the parent and custom={index} on each item.
export const longListVariants = { hidden: {}, visible: {} }
export const longItemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { ...easeOut, delay: 0.02 + Math.min(i, 12) * 0.035 } }),
}

const cx = (...c) => c.filter(Boolean).join(' ')

/* ---------------- Activity indicator ---------------- */
export function Spinner({ size = 28, className = '', label }) {
  const bars = Array.from({ length: 8 })
  return (
    <div className={cx('flex flex-col items-center justify-center gap-3', className)} role="status" aria-live="polite">
      <div className="relative" style={{ width: size, height: size }}>
        {bars.map((_, i) => (
          <span
            key={i}
            className="absolute left-1/2 top-0 rounded-full bg-label-secondary"
            style={{
              width: size * 0.09,
              height: size * 0.28,
              marginLeft: -(size * 0.045),
              transformOrigin: `50% ${size / 2}px`,
              transform: `rotate(${i * 45}deg)`,
              animation: `activity-fade 0.8s linear infinite`,
              animationDelay: `${(i - 8) * 0.1}s`,
            }}
          />
        ))}
      </div>
      {label && <p className="text-subhead text-label-secondary">{label}</p>}
    </div>
  )
}

/* ---------------- Buttons ---------------- */
const btnBase =
  'inline-flex items-center justify-center gap-2 font-semibold select-none whitespace-nowrap ' +
  'transition-[background-color,color,opacity,box-shadow] duration-200 ease-ios ' +
  'disabled:opacity-40 disabled:pointer-events-none'

const btnVariants = {
  filled: 'bg-tint text-white hover:bg-tint-pressed shadow-[0_1px_2px_rgba(0,0,0,0.08)]',
  tinted: 'bg-tint-soft text-tint hover:bg-[rgba(30,107,58,0.16)]',
  gray: 'bg-fill text-label hover:bg-fill-strong',
  plain: 'text-tint hover:bg-tint-soft',
  destructive: 'bg-sys-red text-white hover:bg-[#E0352B]',
  'destructive-tinted': 'bg-[rgba(255,59,48,0.10)] text-sys-red hover:bg-[rgba(255,59,48,0.16)]',
  white: 'bg-white text-label shadow-card hover:bg-white/90',
}
const btnSizes = {
  sm: 'h-8 px-3 text-footnote rounded-full',
  md: 'h-11 px-5 text-body rounded-xl',
  lg: 'h-[50px] px-6 text-body rounded-2xl',
}

export const Button = React.forwardRef(function Button(
  { variant = 'filled', size = 'md', className = '', children, ...props },
  ref
) {
  return (
    <motion.button
      ref={ref}
      whileTap={{ scale: 0.97 }}
      transition={spring}
      className={cx(btnBase, btnVariants[variant], btnSizes[size], className)}
      {...props}
    >
      {children}
    </motion.button>
  )
})

const iconTones = {
  default: 'text-label-secondary hover:text-label hover:bg-fill',
  tint: 'text-tint hover:bg-tint-soft',
  red: 'text-sys-red hover:bg-[rgba(255,59,48,0.10)]',
  gold: 'text-gold hover:bg-gold-soft',
  blue: 'text-sys-blue hover:bg-[rgba(0,122,255,0.10)]',
}

export function IconButton({ label, tone = 'default', className = '', children, size = 'md', ...props }) {
  const dim = size === 'sm' ? 'w-9 h-9' : 'w-11 h-11'
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      transition={spring}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex items-center justify-center rounded-full flex-shrink-0 transition-colors duration-200',
        'disabled:opacity-40 disabled:pointer-events-none',
        dim, iconTones[tone], className
      )}
      {...props}
    >
      {children}
    </motion.button>
  )
}

/* ---------------- Page header (large title) ---------------- */
export function PageHeader({ title, subtitle, back = false, onBack, actions, className = '', compact = false }) {
  const navigate = useNavigate()
  // compact: the back arrow sits beside a smaller title (iOS inline title),
  // so long lists start higher on a phone
  if (compact) {
    return (
      <header className={cx('mb-3 sm:mb-5 flex items-center gap-1.5', className)}>
        {back && (
          <motion.button
            type="button"
            onClick={onBack || (() => navigate(-1))}
            aria-label="Назад"
            className="-ml-2 w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center text-tint hover:bg-tint-soft transition-colors"
            whileTap={{ scale: 0.9 }}
            transition={spring}
          >
            <FiChevronLeft size={28} strokeWidth={2.4} />
          </motion.button>
        )}
        <motion.div
          className="min-w-0 flex-1"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={easeOut}
        >
          <h1 className="text-title2 sm:text-title1 text-label leading-tight truncate">{title}</h1>
          {subtitle && <p className="text-footnote text-label-secondary leading-snug">{subtitle}</p>}
        </motion.div>
        {actions && <div className="flex items-center gap-1 flex-shrink-0">{actions}</div>}
      </header>
    )
  }
  return (
    <header className={cx('mb-5 sm:mb-6', className)}>
      {back && (
        <motion.button
          type="button"
          onClick={onBack || (() => navigate(-1))}
          className="-ml-2 mb-1 inline-flex items-center h-11 pr-3 pl-1 rounded-full text-tint text-body hover:bg-tint-soft transition-colors"
          whileTap={{ scale: 0.96 }}
          transition={spring}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <FiChevronLeft size={26} strokeWidth={2.4} className="-mr-0.5" />
          <span>Назад</span>
        </motion.button>
      )}
      <div className="flex items-end justify-between gap-3">
        <motion.div
          className="min-w-0"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={easeOut}
        >
          <h1 className="text-title1 sm:text-large-title text-label break-words">{title}</h1>
          {subtitle && <p className="mt-1 text-subhead text-label-secondary">{subtitle}</p>}
        </motion.div>
        {actions && <div className="flex items-center gap-1 flex-shrink-0 pb-0.5">{actions}</div>}
      </div>
    </header>
  )
}

/* ---------------- Search field ---------------- */
export function SearchField({ value, onChange, placeholder = 'Пошук', className = '', ...props }) {
  return (
    <label className={cx('relative block', className)}>
      <span className="sr-only">{placeholder}</span>
      <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-label-secondary pointer-events-none" size={17} />
      <input
        type="search"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="field h-10 pl-9 pr-9 [&::-webkit-search-cancel-button]:appearance-none"
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Очистити пошук"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-label-tertiary text-white flex items-center justify-center hover:bg-label-secondary transition-colors"
        >
          <FiX size={13} strokeWidth={3} />
        </button>
      )}
    </label>
  )
}

/* ---------------- Stepper (quantity) ---------------- */
// Presentational only: the parent owns value and the rules.
export function Stepper({ value, onDecrement, onIncrement, onChange, onBlur, min, size = 'md', label = 'Кількість', disabled = false }) {
  const h = size === 'sm' ? 'h-9' : size === 'lg' ? 'h-11' : 'h-10'
  const w = size === 'sm' ? 'w-9' : size === 'lg' ? 'w-11' : 'w-10'
  return (
    <div className={cx('inline-flex items-center rounded-full bg-fill', h, disabled && 'opacity-40 pointer-events-none')} role="group" aria-label={label} aria-disabled={disabled || undefined}>
      <motion.button
        type="button"
        onClick={onDecrement}
        disabled={disabled}
        whileTap={{ scale: 0.85 }}
        transition={spring}
        aria-label="Зменшити"
        className={cx(w, 'h-full flex items-center justify-center rounded-full text-tint text-title3 leading-none hover:bg-fill-strong transition-colors')}
      >
        −
      </motion.button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        step="1"
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        aria-label={label}
        style={{ width: `${Math.max(2, String(value ?? '').length) + 1.4}ch` }}
        className="min-w-[2.75rem] h-full bg-transparent text-center text-headline tabular outline-none"
      />
      <motion.button
        type="button"
        onClick={onIncrement}
        disabled={disabled}
        whileTap={{ scale: 0.85 }}
        transition={spring}
        aria-label="Збільшити"
        className={cx(w, 'h-full flex items-center justify-center rounded-full text-tint text-title3 leading-none hover:bg-fill-strong transition-colors')}
      >
        +
      </motion.button>
    </div>
  )
}

/* ---------------- Pills / badges ---------------- */
const pillTones = {
  gray: 'bg-fill text-label-secondary',
  green: 'bg-tint-soft text-tint',
  gold: 'bg-gold-soft text-gold',
  red: 'bg-[rgba(255,59,48,0.10)] text-sys-red',
  blue: 'bg-[rgba(0,122,255,0.10)] text-sys-blue',
  orange: 'bg-[rgba(255,149,0,0.12)] text-[#C93400]',
}
export function Pill({ tone = 'gray', className = '', children }) {
  return (
    <span className={cx('inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-footnote font-semibold whitespace-nowrap', pillTones[tone], className)}>
      {children}
    </span>
  )
}

export const orderStatusTone = { new: 'orange', processing: 'blue', done: 'green' }

/* ---------------- Grouped section ---------------- */
export function Section({ title, footer, className = '', children }) {
  return (
    <section className={cx('mb-8', className)}>
      {title && <h2 className="px-1 mb-2 text-title3 text-label">{title}</h2>}
      {children}
      {footer && <p className="px-4 mt-2 text-footnote text-label-secondary">{footer}</p>}
    </section>
  )
}

/* ---------------- Empty state ---------------- */
export function EmptyState({ icon, title, text, children }) {
  return (
    <motion.div
      className="flex flex-col items-center text-center py-16 px-6"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={easeOut}
    >
      {icon && <div className="mb-4 text-label-tertiary">{icon}</div>}
      <p className="text-title3 text-label">{title}</p>
      {text && <p className="mt-1 text-subhead text-label-secondary max-w-xs">{text}</p>}
      {children && <div className="mt-5">{children}</div>}
    </motion.div>
  )
}

/* A list that could not be loaded: says why and offers another try */
export function LoadError({ title, reason, onRetry }) {
  return (
    <EmptyState title={title} text={reason}>
      <Button onClick={onRetry}>Спробувати ще раз</Button>
    </EmptyState>
  )
}

/* ---------------- Sortable table header ---------------- */
export function SortTh({ label, active, direction, onClick, align = 'left', className = '' }) {
  const asc = direction === 'asc' || direction === 'ascending'
  return (
    <th
      onClick={onClick}
      aria-sort={active ? (asc ? 'ascending' : 'descending') : 'none'}
      className={cx(
        'px-3 py-2.5 font-semibold text-footnote text-label-secondary cursor-pointer select-none whitespace-nowrap hover:text-label transition-colors',
        align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left',
        className
      )}
    >
      <span className={cx('inline-flex items-center gap-1', align === 'right' && 'flex-row-reverse')}>
        {label}
        <span className={cx('transition-opacity', active ? 'opacity-100 text-tint' : 'opacity-0')}>
          {asc ? <FiChevronUp size={14} strokeWidth={3} /> : <FiChevronDown size={14} strokeWidth={3} />}
        </span>
      </span>
    </th>
  )
}

/* ---------------- Ukrainian plurals ---------------- */
// plural(1,'товар','товари','товарів') → 'товар'; 3 → 'товари'; 5 → 'товарів'
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return many
  if (b === 1) return one
  if (b >= 2 && b <= 4) return few
  return many
}

/* iOS segmented control. The white thumb is measured in place and slides
   between segments; it never animates on first render, so it cannot
   "drop in" when the page appears. */
export function SegmentedControl({ options, value, onSelect, ariaLabel, renderSuffix, className = '' }) {
  const trackRef = useRef(null)
  const btnRefs = useRef({})
  const [thumb, setThumb] = useState(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = btnRefs.current[value]
      if (!el) return setThumb(null)
      setThumb({ left: el.offsetLeft, width: el.offsetWidth })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (trackRef.current) ro.observe(trackRef.current)
    Object.values(btnRefs.current).forEach(b => b && ro.observe(b))
    return () => ro.disconnect()
  }, [value, options.length])

  return (
    <div
      ref={trackRef}
      className={`relative flex p-0.5 rounded-[10px] bg-fill h-10 ${className}`}
      role="group"
      aria-label={ariaLabel}
    >
      {thumb && (
        <motion.span
          aria-hidden="true"
          className="absolute top-0.5 bottom-0.5 left-0 rounded-[8px] bg-white shadow-[0_3px_8px_rgba(0,0,0,0.12),0_3px_1px_rgba(0,0,0,0.04)]"
          initial={false}
          animate={{ x: thumb.left, width: thumb.width }}
          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        />
      )}
      {options.map(o => {
        const active = o.key === value
        return (
          <button
            key={o.key}
            ref={el => { btnRefs.current[o.key] = el }}
            type="button"
            onClick={() => onSelect(o.key)}
            aria-pressed={active}
            aria-label={o.ariaLabel}
            title={o.ariaLabel}
            className={`relative z-[1] px-3 text-footnote rounded-[8px] transition-colors duration-200 ${active ? 'text-label font-semibold' : 'text-label-secondary font-medium hover:text-label'}`}
          >
            <span className="inline-flex items-center gap-0.5">
              {o.label}
              {active && renderSuffix ? renderSuffix(o) : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
