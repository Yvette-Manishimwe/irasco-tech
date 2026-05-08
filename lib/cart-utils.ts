// Cart utilities with guest cart support

import { cartAPI } from './api'
import { getCurrentUser } from './auth-api'

const GUEST_CART_KEY = 'guest-cart'

export interface CartItem {
  id: string
  product_id: string
  quantity: number
  product?: any
}

// Get cart items (supports both logged-in and guest users)
export async function getCartItems(): Promise<CartItem[]> {
  const user = getCurrentUser()
  
  if (user) {
    // Use API for logged-in users
    try {
      const response = await cartAPI.getItems()
      return response.items
    } catch (error) {
      console.error('Error fetching cart:', error)
      return []
    }
  } else {
    // Use sessionStorage for guest users
    if (typeof window === 'undefined') return []
    const cartStr = sessionStorage.getItem(GUEST_CART_KEY)
    if (!cartStr) return []
    try {
      return JSON.parse(cartStr)
    } catch {
      return []
    }
  }
}

// Add to cart (supports both logged-in and guest users)
export async function addToCart(productId: string, quantity: number = 1): Promise<void> {
  const user = getCurrentUser()
  
  if (user) {
    // Use API for logged-in users
    await cartAPI.addItem(productId, quantity)
  } else {
    // Use sessionStorage for guest users
    if (typeof window === 'undefined') return
    
    const cartStr = sessionStorage.getItem(GUEST_CART_KEY)
    const cart: CartItem[] = cartStr ? JSON.parse(cartStr) : []
    
    const existingItem = cart.find(item => item.product_id === productId)
    if (existingItem) {
      existingItem.quantity += quantity
    } else {
      cart.push({
        id: `guest-${Date.now()}-${Math.random()}`,
        product_id: productId,
        quantity,
      })
    }
    
    sessionStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart))
    // Dispatch custom event to update cart icon
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('cartUpdated'))
    }
  }
}

// Remove from cart
export async function removeFromCart(itemId: string): Promise<void> {
  const user = getCurrentUser()
  
  if (user) {
    // Use API for logged-in users
    await cartAPI.removeItem(itemId)
  } else {
    // Use sessionStorage for guest users
    if (typeof window === 'undefined') return
    
    const cartStr = sessionStorage.getItem(GUEST_CART_KEY)
    if (!cartStr) return
    
    const cart: CartItem[] = JSON.parse(cartStr)
    const filtered = cart.filter(item => item.id !== itemId)
    sessionStorage.setItem(GUEST_CART_KEY, JSON.stringify(filtered))
    // Dispatch custom event to update cart icon
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('cartUpdated'))
    }
  }
}

// Migrate guest cart to user account after login
export async function migrateGuestCartToUser(): Promise<void> {
  if (typeof window === 'undefined') return
  
  const cartStr = sessionStorage.getItem(GUEST_CART_KEY)
  if (!cartStr) return
  
  const guestCart: CartItem[] = JSON.parse(cartStr)
  
  // Add all guest cart items to user's cart via API
  for (const item of guestCart) {
    try {
      await cartAPI.addItem(item.product_id, item.quantity)
    } catch (error) {
      console.error('Error migrating cart item:', error)
    }
  }
  
  // Clear guest cart
  sessionStorage.removeItem(GUEST_CART_KEY)
}
