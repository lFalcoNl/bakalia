// frontend/src/App.jsx
import React from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { MotionConfig, motion } from 'framer-motion'
import NavBar from './components/NavBar'
import Footer from './components/Footer'
import PrivateRoute from './components/PrivateRoute'
import ErrorBoundary from './components/ErrorBoundary'
import ScrollToTopButton from './components/ScrollToTopButton'

import HomePage from './pages/HomePage'
import CategoryPage from './pages/CategoryPage'
import ProductPage from './pages/ProductPage'
import CartPage from './pages/CartPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import AdminProducts from './pages/AdminProductsPage'
import AdminOrders from './pages/AdminOrdersPage'
import AdminUsers from './pages/AdminUsersPage'
import PrintPage from './pages/PrintPage'
import ScrollToTop from './components/ScrollToTop'

export default function App() {
  const location = useLocation()
  // Sign-in screens: the form sits in the middle of the screen and there is no footer,
  // since the logo and site name are already on screen
  const isAuth = ['/login', '/register'].includes(location.pathname)

  return (
    // reducedMotion="user": springs and fades turn off when the OS asks for less motion
    <MotionConfig reducedMotion="user">
      <div className="flex flex-col min-h-screen min-h-[100dvh] bg-grouped">
        <NavBar />

        <ScrollToTop />

        <main className={`flex-grow w-full max-w-[1300px] mx-auto px-4 pt-4 pb-8 sm:pt-6 ${isAuth ? 'flex flex-col' : ''}`}>
          {/* Pages cross-fade in place, like switching tabs on iOS (no vertical movement) */}
          <motion.div
            key={location.pathname}
            className={isAuth ? 'flex-1 flex flex-col' : undefined}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <ErrorBoundary resetKey={location.pathname}>
            <Routes location={location}>
              {/* public */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* protected */}
              <Route element={<PrivateRoute />}>
                {/* user */}
                <Route path="/" element={<HomePage />} />
                <Route path="/category/:category" element={<CategoryPage />} />
                <Route path="/cart" element={<CartPage />} />

                {/* admin */}
                <Route element={<PrivateRoute adminOnly />}>
                  <Route path="/admin/print" element={<PrintPage />} />
                  <Route path="/admin/products" element={<AdminProducts />} />
                  <Route path="/admin/orders" element={<AdminOrders />} />
                  <Route path="/admin/users" element={<AdminUsers />} />
                </Route>
              </Route>

              {/* fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </ErrorBoundary>
          </motion.div>
        </main>

        {!isAuth && <Footer />}
        {/* Room for the bottom tab bar on phones/tablets */}
        <div className="tabbar-space lg:hidden print:hidden" aria-hidden="true" />
        <ScrollToTopButton />
      </div>
    </MotionConfig>
  )
}
