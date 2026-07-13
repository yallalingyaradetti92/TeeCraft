import React, { useEffect, useState } from 'react'
import { api } from '../api'

const STATUSES = ['MOCK_PAID', 'PRINTING', 'SHIPPED', 'DELIVERED', 'CANCELLED']

export default function Admin() {
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')

  const load = () => api.getOrders().then(setOrders).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const changeStatus = async (id, status) => {
    try {
      await api.setOrderStatus(id, status)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="page">
      <h1>Orders</h1>
      {error && <p className="error">{error}</p>}
      {orders.length === 0 && <p className="muted">No orders yet.</p>}
      {orders.map((o) => (
        <div key={o.id} className="order-card">
          <div className="order-head">
            <strong>#{o.id} · {o.customer_name}</strong>
            <span className="muted">{new Date(o.created_at).toLocaleString()}</span>
            <select value={o.status} onChange={(e) => changeStatus(o.id, e.target.value)}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <strong>₹{o.total}</strong>
          </div>
          <div className="order-items">
            {o.items.map((i, idx) => (
              <div key={idx} className="order-item">
                {i.design_preview_url
                  ? <img src={i.design_preview_url} alt="design" className="order-thumb" style={{ background: i.color }} />
                  : <div className="order-thumb plain" style={{ background: i.color }} />}
                <span>{i.product_name} · {i.size} · x{i.quantity} · ₹{i.unit_price}</span>
              </div>
            ))}
          </div>
          <p className="muted small">{o.email} — {o.address}</p>
        </div>
      ))}
    </div>
  )
}
