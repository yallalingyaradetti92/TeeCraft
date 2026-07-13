import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import ShirtMockup from '../components/ShirtMockup'

export default function Home() {
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api.getProducts().then(setProducts).catch((e) => setError(e.message))
  }, [])

  return (
    <div className="page">
      <section className="hero">
        <h1>Wear your own ideas.</h1>
        <p>Pick a tee, open the designer, drop in your artwork or text — we print and ship it.</p>
      </section>
      {error && <p className="error">{error}</p>}
      <div className="grid">
        {products.map((p) => (
          <div key={p.id} className="card">
            <ShirtMockup color={p.colors[0]} style={p.style} width={220} />
            <h3>{p.name}</h3>
            <p className="muted">{p.description}</p>
            <div className="swatches">
              {p.colors.map((c) => (
                <span key={c} className="swatch" style={{ background: c }} />
              ))}
            </div>
            <div className="card-footer">
              <strong>₹{p.base_price}</strong>
              <Link className="btn" to={`/design/${p.id}`}>Customize</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
