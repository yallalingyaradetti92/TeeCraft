import React from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../App'

export default function Cart() {
  const cart = useCart()

  if (cart.items.length === 0) {
    return (
      <div className="page center">
        <h2>Your cart is empty</h2>
        <Link className="btn primary" to="/">Browse tees</Link>
      </div>
    )
  }

  return (
    <div className="page narrow">
      <h1>Cart</h1>
      {cart.items.map((item) => (
        <div key={item.key} className="cart-row">
          {item.preview
            ? <img src={item.preview} alt="design preview" className="cart-preview" style={{ background: item.color }} />
            : <div className="cart-preview plain" style={{ background: item.color }} />}
          <div className="cart-info">
            <strong>{item.productName}</strong>
            <span className="muted">Size {item.size} · Qty {item.quantity} · {item.designId ? 'Custom print' : 'Plain'}</span>
          </div>
          <div className="cart-actions">
            <strong>₹{item.unitPrice * item.quantity}</strong>
            <button className="btn danger small" onClick={() => cart.remove(item.key)}>Remove</button>
          </div>
        </div>
      ))}
      <div className="cart-total">
        <span>Total</span>
        <strong>₹{cart.total}</strong>
      </div>
      <Link className="btn primary big" to="/checkout">Checkout</Link>
    </div>
  )
}
