import React, { createContext, useContext, useEffect, useState } from 'react'
import { Routes, Route, Link, NavLink } from 'react-router-dom'
import Home from './pages/Home'
import Editor from './pages/Editor'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Admin from './pages/Admin'

const CartContext = createContext(null)
export const useCart = () => useContext(CartContext)

export default function App() {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cart') || '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items))
  }, [items])

  const cart = {
    items,
    add: (item) => setItems((prev) => [...prev, { ...item, key: Date.now() + Math.random() }]),
    remove: (key) => setItems((prev) => prev.filter((i) => i.key !== key)),
    clear: () => setItems([]),
    total: items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
  }

  return (
    <CartContext.Provider value={cart}>
      <header className="topbar">
        <Link to="/" className="logo">Tee<span>Craft</span></Link>
        <nav>
          <NavLink to="/">Shop</NavLink>
          <NavLink to="/cart">Cart ({items.length})</NavLink>
          <NavLink to="/admin">Admin</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/design/:productId" element={<Editor />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
    </CartContext.Provider>
  )
}
