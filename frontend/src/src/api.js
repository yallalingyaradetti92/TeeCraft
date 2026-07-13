async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}))
    throw new Error(detail.detail || `Request failed (${res.status})`)
  }
  return res.json()
}

export const api = {
  getProducts: () => request('/api/products'),
  getProduct: (id) => request(`/api/products/${id}`),
  uploadImage: (file) => {
    const form = new FormData()
    form.append('file', file)
    return request('/api/designs/upload-image', { method: 'POST', body: form })
  },
  saveDesign: (payload) => request('/api/designs', { method: 'POST', body: JSON.stringify(payload) }),
  createOrder: (payload) => request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getOrders: () => request('/api/orders'),
  setOrderStatus: (id, status) =>
    request(`/api/orders/${id}/status?status=${encodeURIComponent(status)}`, { method: 'PATCH' }),
}

export const PRINT_CHARGE = 199 // keep in sync with backend DESIGN_PRINT_CHARGE
