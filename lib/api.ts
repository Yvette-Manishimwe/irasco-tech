// API client utilities

const API_BASE = '/api'

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== 'undefined' 
    ? document.cookie.split('; ').find(row => row.startsWith('auth-token='))?.split('=')[1]
    : null

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(error.error || `HTTP ${response.status}`)
  }

  return response.json()
}

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    apiRequest<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (data: { email: string; password: string; fullName: string; role?: string; phone?: string }) =>
    apiRequest<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  me: () =>
    apiRequest<{ user: any }>('/auth/me'),

  logout: () =>
    apiRequest('/auth/logout', { method: 'POST' }),
}

// Products API
export const productsAPI = {
  getAll: (params?: { seller_id?: string; category?: string }) => {
    const searchParams = new URLSearchParams()
    if (params?.seller_id) searchParams.set('seller_id', params.seller_id)
    if (params?.category) searchParams.set('category', params.category)
    const query = searchParams.toString()
    return apiRequest<{ products: any[] }>(`/products${query ? `?${query}` : ''}`)
  },

  getById: (id: string) =>
    apiRequest<{ product: any }>(`/products/${id}`),
}

// Cart API
export const cartAPI = {
  getItems: () =>
    apiRequest<{ items: any[] }>('/cart'),

  addItem: (productId: string, quantity: number = 1) =>
    apiRequest<{ message: string }>('/cart', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    }),

  removeItem: (itemId: string) =>
    apiRequest<{ message: string }>(`/cart?itemId=${itemId}`, {
      method: 'DELETE',
    }),
}

// Orders API
export const ordersAPI = {
  getAll: (status?: string) => {
    const query = status ? `?status=${status}` : ''
    return apiRequest<{ orders: any[] }>(`/orders${query}`)
  },

  getById: (id: string) =>
    apiRequest<{ order: any }>(`/orders/${id}`),

  create: (data: {
    productId: string
    sellerId: string
    quantity: number
    negotiatedPrice: number
    deliveryAddress: string
    phoneNumber: string
  }) =>
    apiRequest<{ order: any }>('/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, updates: any) =>
    apiRequest<{ order: any }>(`/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),
}

// Chat API
export const chatAPI = {
  getMessages: (orderId: string) =>
    apiRequest<{ messages: any[] }>(`/chat/${orderId}`),

  sendMessage: (orderId: string, message: string) =>
    apiRequest<{ message: any }>(`/chat/${orderId}`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
}
