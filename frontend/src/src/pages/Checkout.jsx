import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useCart } from '../App'

export default function Checkout() {
  const cart = useCart()
  const [form, setForm] = useState({ customer_name: '', email: '', phone: '', address: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [order, setOrder] = useState(null)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const placeOrder = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const created = await api.createOrder({
        ...form,
        items: cart.items.map((i) => ({
          product_id: i.productId,
          design_id: i.designId,
          color: i.color,
          size: i.size,
          quantity: i.quantity,
        })),
      })
      cart.clear()
      setOrder(created)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (order) {
    return (
      <div className="page center">
        <h1>Order placed 🎉</h1>
        <p>Order <strong>#{order.id}</strong> for ₹{order.total} — status <strong>{order.status}</strong>.</p>
        <p className="muted">Payment is mocked for now; Razorpay integration is the next step.</p>
        <Link className="btn primary" to="/">Back to shop</Link>
      </div>
    )
  }

  if (cart.items.length === 0) {
    return (
      <div className="page center">
        <h2>Nothing to check out</h2>
        <Link className="btn primary" to="/">Browse tees</Link>
      </div>
    )
  }

  return (
    <div className="page narrow">
      <h1>Checkout</h1>
      <form onSubmit={placeOrder} className="form">
        <label>Full name<input required value={form.customer_name} onChange={set('customer_name')} /></label>
        <label>Email<input required type="email" value={form.email} onChange={set('email')} /></label>
        <label>Phone<input value={form.phone} onChange={set('phone')} /></label>
        <label>Delivery address<textarea required rows={3} value={form.address} onChange={set('address')} /></label>
        <div className="cart-total"><span>Total</span><strong>₹{cart.total}</strong></div>
        {error && <p className="error">{error}</p>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Placing…' : 'Place order (mock pay)'}</button>
      </form>
    </div>
  )
}
