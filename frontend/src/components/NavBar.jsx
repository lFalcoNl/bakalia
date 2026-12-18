// frontend/src/components/NavBar.jsx
// Desktop: translucent top bar with inline navigation.
// Phones & tablets: compact top bar + iOS-style bottom tab bar.
import React, { useContext, useState, useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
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
      {/* ---------- Top bar ---------- */}
      <header
        className="sticky top-0 z-50 material-bar hairline-b print:hidden"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="max-w-[1300px] mx-auto flex items-center h-[52px] lg:h-14 px-4 gap-3">
          <NavLink to="/" className="flex items-center gap-2.5 flex-shrink-0 rounded-lg press" aria-label="Бакалійний двір, на головну">
            <img
              src="/images/logo/mainLogo.png"
              alt=""
              className="h-8 w-8 lg:h-9 lg:w-9 rounded-[9px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)]"
            />
            <span className="hidden sm:block text-headline text-label">Бакалійний двір</span>
          </NavLink>

          <div className="flex-1" />

          {/* Desktop navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Основна навігація">
            {links.map(({ to, label, Icon, badge, end }) => (
              <NavLink key={to} to={to} end={end} className="relative rounded-full">
                {({ isActive }) => (
                  <span className={`relative z-10 flex items-center gap-2 h-9 px-3.5 rounded-full text-subhead font-medium transition-colors duration-200 ${isActive ? 'text-tint' : 'text-label-secondary hover:text-label'}`}>
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 -z-10 rounded-full bg-tint-soft"
                        transition={spring}
                      />
                    )}
                    <span className="relative">
                      <Icon size={17} />
                      {to === '/cart' && <CartBadge count={badge} bounce={bounce} className="-top-2 -right-2.5" />}
                    </span>
                    {label}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* User + logout */}
          {user && (
            <div className="flex items-center gap-1 lg:gap-2 lg:ml-3 lg:pl-3 lg:border-l lg:border-separator min-w-0">
              <span
                className="max-w-[120px] truncate text-subhead text-label-secondary"
                title={user.surname}
              >
                {firstName}
              </span>
              <motion.button
                onClick={() => logout()}
                whileTap={{ scale: 0.92 }}
                transition={spring}
                className="flex items-center gap-1.5 h-9 px-2.5 lg:px-3 rounded-full text-subhead font-medium text-sys-red hover:bg-[rgba(255,59,48,0.08)] transition-colors"
                aria-label="Вихід"
              >
                <FiLogOut size={17} />
                <span className="hidden lg:inline">Вихід</span>
              </motion.button>
            </div>
          )}
        </div>
      </header>

      {/* ---------- Bottom tab bar (phones & tablets) ---------- */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 material-bar hairline-t pb-safe print:hidden"
        aria-label="Навігація"
      >
        <ul className="flex items-stretch justify-around max-w-xl mx-auto h-[56px]">
          {links.map(({ to, label, Icon, badge, end }) => (
            <li key={to} className="flex-1">
              <NavLink to={to} end={end} className="block h-full">
                {({ isActive }) => (
                  <motion.span
                    whileTap={{ scale: 0.88 }}
                    transition={spring}
                    className={`flex flex-col items-center justify-center h-full gap-[3px] transition-colors duration-200 ${isActive ? 'text-tint' : 'text-label-secondary'}`}
                  >
                    <span className="relative">
                      <Icon size={23} strokeWidth={isActive ? 2.4 : 1.9} />
                      {to === '/cart' && <CartBadge count={badge} bounce={bounce} className="-top-1.5 -right-3" />}
                    </span>
                    <span className="text-[10px] leading-none font-medium tracking-[0.1px]">{label}</span>
                  </motion.span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
