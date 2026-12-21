// frontend/src/components/NavBar.jsx
// Desktop: one floating Liquid Glass bar with the logo, navigation and account.
// Phones & tablets: compact top bar + floating "Liquid Glass" tab bar
// (iOS 26 style: glass capsule, lens bubble that follows the finger,
// shrinks while scrolling down).
import React, { useContext, useState, useEffect, useRef } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FiHome,
  FiShoppingBag,
  FiBox,
  FiClipboard,
  FiUsers,
  FiLogOut,
  FiLogIn,
  FiUserPlus,
} from 'react-icons/fi'
import { spring } from './ui'

// How far the selection bubble reaches past its tab on each side
const BUBBLE_GROW = 4

function CartBadge({ count, bounce, className = '' }) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.span
          key="badge"
          initial={{ scale: 0 }}
          animate={bounce ? { scale: [1, 1.35, 1] } : { scale: 1 }}
          exit={{ scale: 0 }}
          transition={bounce ? { duration: 0.45, ease: 'easeOut' } : spring}
          className={`absolute min-w-[18px] h-[18px] px-1 rounded-full bg-sys-red text-white text-[11px] font-semibold leading-[18px] text-center tabular ${className}`}
        >
          {count}
        </motion.span>
      )}
    </AnimatePresence>
  )
}

export default function NavBar() {
  const { user, logout } = useContext(AuthContext)
  const { cart } = useCart()
  const prevCount = useRef(cart.length)
  const [bounce, setBounce] = useState(false)

  // bounce animation when cart grows
  useEffect(() => {
    const grew = cart.length > prevCount.current
    prevCount.current = cart.length
    if (grew) {
      setBounce(true)
      const t = setTimeout(() => setBounce(false), 600)
      return () => clearTimeout(t)
    }
  }, [cart.length])

  const links = user
    ? [
      { to: '/', label: 'Головна', Icon: FiHome, end: true },
      { to: '/cart', label: 'Кошик', Icon: FiShoppingBag, badge: cart.length },
      ...(user.role === 'admin'
        ? [
          { to: '/admin/products', label: 'Товари', Icon: FiBox },
          { to: '/admin/orders', label: 'Замовлення', Icon: FiClipboard },
          { to: '/admin/users', label: 'Користувачі', Icon: FiUsers },
        ]
        : []),
    ]
    : [
      { to: '/login', label: 'Вхід', Icon: FiLogIn },
      { to: '/register', label: 'Реєстрація', Icon: FiUserPlus },
    ]

  const firstName = user?.surname?.split(' ')[0]

  return (
    <>
      {/* ---------- Top bar ----------
          On desktop the header itself has no blur: a blurred parent would stop the glass
          bar from showing the page behind it. It only fades the page out at the very top. */}
      <header className="sticky top-0 z-50 max-lg:material-bar max-lg:hairline-b pt-[env(safe-area-inset-top)] lg:pt-[max(12px,env(safe-area-inset-top))] lg:px-4 lg:pointer-events-none lg:bg-gradient-to-b lg:from-grouped lg:from-[14px] lg:to-transparent print:hidden">
        <div className="relative max-w-[1300px] lg:max-w-[1268px] mx-auto flex items-center h-[52px] px-4 gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:h-[60px] lg:pl-3 lg:pr-2.5 lg:liquid-glass lg:rounded-full lg:pointer-events-auto">
          <NavLink to="/" className="relative z-[1] justify-self-start flex items-center gap-2.5 flex-shrink-0 rounded-lg press" aria-label="Бакалійний двір, на головну">
            <img
              src="/images/logo/mainLogo.png"
              alt=""
              className="h-8 w-8 lg:h-9 lg:w-9 rounded-[9px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)]"
            />
            <span className={`hidden sm:block text-headline text-label whitespace-nowrap ${user?.role === 'admin' ? 'lg:hidden xl:block' : ''}`}>Бакалійний двір</span>
          </NavLink>

          <div className="flex-1 lg:hidden" />

          {/* Desktop navigation: same tabs and sliding bubble as the phone tab bar */}
          <nav className="hidden lg:block relative z-[1]" aria-label="Основна навігація">
            <ul className="flex items-center gap-0.5">
              {links.map(({ to, label, Icon, badge, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    aria-label={to === '/cart' && badge ? `${label}, товарів: ${badge}` : undefined}
                    className="relative block rounded-full outline-offset-[-2px]"
                  >
                    {({ isActive }) => (
                      <span className={`relative flex items-center gap-2 h-10 px-3 xl:px-4 rounded-full text-subhead font-semibold transition-colors duration-200 ${isActive ? 'text-tint' : 'text-label hover:bg-[rgba(118,118,128,0.08)]'}`}>
                        {isActive && (
                          <motion.span
                            layoutId="nav-bubble"
                            aria-hidden="true"
                            className="absolute inset-0 rounded-full bg-[rgba(118,118,128,0.14)]"
                            transition={{ type: 'spring', stiffness: 520, damping: 38, mass: 0.8 }}
                          />
                        )}
                        <span className="relative">
                          <Icon size={17} strokeWidth={isActive ? 2.4 : 1.9} />
                          {to === '/cart' && <CartBadge count={badge} bounce={bounce} className="-top-2 -right-2.5" />}
                        </span>
                        <span className={`relative ${to === '/cart' && badge ? 'ml-1.5' : ''}`}>{label}</span>
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          {/* User + logout */}
          {user && (
            <div className="relative z-[1] justify-self-end flex items-center gap-1 lg:gap-2 min-w-0">
              <span
                className="max-w-[120px] xl:max-w-[190px] truncate text-subhead text-label-secondary"
                title={user.surname}
              >
                {firstName}
              </span>
              <motion.button
                onClick={() => logout()}
                whileTap={{ scale: 0.92 }}
                transition={spring}
                className="flex items-center gap-1.5 h-9 lg:h-10 px-2.5 lg:px-3.5 rounded-full text-subhead font-medium text-sys-red hover:bg-[rgba(255,59,48,0.08)] transition-colors"
                aria-label="Вихід"
              >
                <FiLogOut size={17} />
                <span className={`hidden ${user.role === 'admin' ? 'xl:inline' : 'lg:inline'}`}>Вихід</span>
              </motion.button>
            </div>
          )}
        </div>
      </header>

      {/* ---------- Floating Liquid Glass tab bar (phones & tablets) ---------- */}
      <GlassTabBar links={links} bounce={bounce} />
    </>
  )
}

/* Which tab owns the current path. Category pages belong to Home. */
function activeIndexFor(pathname, links) {
  const i = links.findIndex(l => (l.end ? pathname === l.to : pathname === l.to || pathname.startsWith(l.to + '/')))
  if (i !== -1) return i
  if (pathname.startsWith('/category/')) return links.findIndex(l => l.to === '/')
  return -1
}

function GlassTabBar({ links, bounce }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const listRef = useRef(null)
  const drag = useRef({ active: false, moved: false, startX: 0 })
  const suppressClick = useRef(false)
  const [pressed, setPressed] = useState(false)
  const [hoverIndex, setHoverIndex] = useState(null)
  const [compact, setCompact] = useState(false)

  const n = links.length
  const activeIndex = activeIndexFor(pathname, links)
  const bubbleIndex = pressed && hoverIndex !== null ? hoverIndex : activeIndex
  const edge = bubbleIndex === 0 || bubbleIndex === n - 1

  // Shrink while scrolling down, grow back when scrolling up or near the top.
  useEffect(() => {
    let last = window.scrollY
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const y = window.scrollY
        const dy = y - last
        if (y < 40) setCompact(false)
        else if (dy > 8) setCompact(true)
        else if (dy < -8) setCompact(false)
        if (Math.abs(dy) > 8 || y < 40) last = y
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame) }
  }, [])

  useEffect(() => { setCompact(false) }, [pathname])

  const indexAt = clientX => {
    const r = listRef.current.getBoundingClientRect()
    const i = Math.floor(((clientX - r.left) / r.width) * n)
    return Math.max(0, Math.min(n - 1, i))
  }

  // Touch, hold and slide across the bar: the lens follows the finger
  // and the tab under it opens on release.
  const onPointerDown = e => {
    if (e.button !== undefined && e.button !== 0) return
    drag.current = { active: true, moved: false, startX: e.clientX }
    setCompact(false)
    setPressed(true)
    setHoverIndex(indexAt(e.clientX))

    const move = ev => {
      if (!drag.current.active) return
      if (Math.abs(ev.clientX - drag.current.startX) > 8) drag.current.moved = true
      setHoverIndex(indexAt(ev.clientX))
    }
    const end = ev => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      const wasDrag = drag.current.moved && ev.type === 'pointerup'
      drag.current.active = false
      setPressed(false)
      setHoverIndex(null)
      if (wasDrag) {
        suppressClick.current = true
        setTimeout(() => { suppressClick.current = false }, 350)
        const target = links[indexAt(ev.clientX)]
        if (target && target.to !== pathname) navigate(target.to)
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  // Full words, never "Замовле…": shrink a label that does not fit its tab
  useEffect(() => {
    const list = listRef.current
    if (!list || compact) return
    // Keep a clear gap around every word: shrink the text a little first,
    // trim the side padding only on the narrowest phones.
    const over = el => el.scrollWidth > el.clientWidth + 0.5
    const fit = () => list.querySelectorAll('[data-tab-label]').forEach(el => {
      el.style.fontSize = ''
      el.style.paddingInline = ''
      for (let px = 10; px > 9 && over(el); px -= 0.5) el.style.fontSize = (px - 0.5) + 'px'
      for (let pad = 5; pad >= 2 && over(el); pad--) el.style.paddingInline = pad + 'px'
      for (let px = 8.5; px >= 8 && over(el); px -= 0.5) el.style.fontSize = px + 'px'
    })
    let alive = true
    const raf = requestAnimationFrame(fit)
    // The web font can load after the first pass and widen the words
    document.fonts?.ready.then(() => alive && fit())
    const ro = new ResizeObserver(fit)
    ro.observe(list)
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect() }
  }, [n, compact])

  return (
    <div
      className={`lg:hidden fixed inset-x-0 z-50 flex justify-center px-2 pointer-events-none print:hidden`}
      style={{ bottom: 'var(--tabbar-offset)' }}
    >
      <motion.nav
        aria-label="Навігація"
        className="liquid-glass pointer-events-auto rounded-full w-full"
        animate={{ height: compact ? 50 : 64, scale: compact ? 0.94 : 1, y: compact ? 4 : 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        // One full-width capsule on every screen, signed in or not
        style={{ originY: 1, maxWidth: 480 }}
      >
        <ul
          ref={listRef}
          onPointerDown={onPointerDown}
          onClickCapture={e => { if (suppressClick.current) { e.preventDefault(); e.stopPropagation() } }}
          className="relative z-[1] grid h-full p-1 select-none touch-none"
          style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
        >
          {/* Selection bubble: soft grey at rest, a clear magnifying lens while touched */}
          {bubbleIndex !== -1 && (
            <motion.span
              aria-hidden="true"
              className={`absolute top-1 bottom-1 rounded-full transition-[left,width] duration-[420ms] ease-[cubic-bezier(0.32,1.25,0.5,1)] ${pressed ? 'liquid-lens' : 'bg-[rgba(118,118,128,0.14)]'}`}
              style={{
                // Middle tabs: a little wider than the tab on both sides.
                // End tabs sit exactly on their tab, so the word stays centred.
                left: `calc(${(bubbleIndex * 100) / n}% + 4px - ${(bubbleIndex * 8) / n}px - ${edge ? 0 : BUBBLE_GROW}px)`,
                width: `calc(${100 / n}% - ${8 / n}px + ${edge ? 0 : BUBBLE_GROW * 2}px)`,
              }}
              initial={false}
              animate={{ scale: pressed ? 1.16 : 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 38, mass: 0.8 }}
            />
          )}

          {links.map(({ to, label, Icon, badge, end }, i) => {
            const lit = i === bubbleIndex
            return (
              <li key={to} className="relative min-w-0">
                <NavLink
                  to={to}
                  end={end}
                  draggable={false}
                  aria-current={i === activeIndex ? 'page' : undefined}
                  aria-label={to === '/cart' && badge ? `${label}, товарів: ${badge}` : label}
                  className="flex flex-col items-center justify-center h-full rounded-full outline-offset-[-2px]"
                >
                  <motion.span
                    animate={{ scale: pressed && lit ? 1.14 : 1, y: compact ? 0 : -1 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 30 }}
                    className={`relative flex transition-colors duration-200 ${lit ? 'text-tint' : 'text-label'}`}
                  >
                    <Icon size={compact ? 21 : 22} strokeWidth={lit ? 2.4 : 1.9} />
                    {to === '/cart' && <CartBadge count={badge} bounce={bounce} className="-top-1.5 -right-3" />}
                  </motion.span>
                  <AnimatePresence initial={false}>
                    {!compact && (
                      <motion.span
                        key="label"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18 }}
                        data-tab-label
                        className={`block max-w-full whitespace-nowrap overflow-hidden pt-[3px] leading-[12px] font-semibold transition-colors duration-200 text-[10px] tracking-[-0.2px] px-1.5 ${lit ? 'text-tint' : 'text-label'}`}
                      >
                        {label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </NavLink>
              </li>
            )
          })}
        </ul>
      </motion.nav>
    </div>
  )
}
