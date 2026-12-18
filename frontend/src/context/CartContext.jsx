import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react'

import { unitPrice, sumLines } from '../utils/pricing'

const CartContext = createContext()

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('cart'))
      return Array.isArray(stored)
        ? stored.map(item => ({
            ...item,
            quantity: Number(item.quantity) || 0
          }))
        : []
    } catch {
      return []
    }
  })

  /* -------------------- persist cart -------------------- */
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart))
  }, [cart])

  /* -------------------- helpers -------------------- */
  const getUnitPrice = (product, quantity) => (product ? unitPrice(product, Number(quantity) || 0) : 0)

  /* -------------------- actions -------------------- */
  const addItem = (product, quantity = 1) => {
    setCart(prev => {
      const qty = Math.max(Number(quantity) || 0, product.minOrder || 1)
      const id = product._id

      const idx = prev.findIndex(
        i => (i.product?._id ?? i.productId?._id) === id
      )

      if (idx !== -1) {
        const updated = [...prev]
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + qty
        }
        return updated
      }

      return [...prev, { product, quantity: qty }]
    })
  }

  const updateItem = (productId, quantity) => {
    const qty = Number(quantity) || 0

    setCart(prev =>
      prev.map(item =>
        (item.product?._id ?? item.productId?._id) === productId
          ? { ...item, quantity: qty }
          : item
      )
    )
  }

  const removeItem = productId => {
    setCart(prev =>
      prev.filter(
        item => (item.product?._id ?? item.productId?._id) !== productId
      )
    )
  }

  const clearCart = () => setCart([])

  /* -------------------- total price -------------------- */
  const totalPrice = useMemo(() => sumLines(
    cart
      .map(item => ({ product: item.product ?? item.productId, quantity: Number(item.quantity) || 0 }))
      .filter(l => l.product)
      .map(l => ({ price: getUnitPrice(l.product, l.quantity), quantity: l.quantity }))
  ), [cart])

  /* -------------------- provider -------------------- */
  return (
    <CartContext.Provider
      value={{
        cart,
        addItem,
        updateItem,
        removeItem,
        clearCart,
        totalPrice
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
