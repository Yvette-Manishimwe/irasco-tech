const PRODUCTS_STORAGE_KEY = "products"
const CART_ITEMS_STORAGE_KEY = "cartItems"
const ORDERS_STORAGE_KEY = "orders"
const SELLERS_STORAGE_KEY = "sellers"

// Mock data
const mockProducts = [
  {
    id: "1",
    seller_id: "seller1",
    name: 'MacBook Pro 14"',
    description: "High-performance laptop with M3 Pro chip",
    price: 1999,
    stock_quantity: 5,
    rating: 4.8,
    image_url: "/macbook-pro.png",
    category: "Laptops",
    created_at: new Date().toISOString(),
  },
  {
    id: "2",
    seller_id: "seller1",
    name: "Dell XPS 15",
    description: "Premium Windows laptop with RTX graphics",
    price: 1799,
    stock_quantity: 8,
    rating: 4.7,
    image_url: "/dell-xps-15-laptop.jpg",
    category: "Laptops",
    created_at: new Date().toISOString(),
  },
  {
    id: "3",
    seller_id: "seller2",
    name: "iPhone 15 Pro",
    description: "Latest iPhone with A17 Pro chip",
    price: 999,
    stock_quantity: 12,
    rating: 4.9,
    image_url: "/iphone-15-pro.png",
    category: "Phones",
    created_at: new Date().toISOString(),
  },
  {
    id: "4",
    seller_id: "seller2",
    name: "Samsung Galaxy S24",
    description: "Flagship Android phone with advanced AI",
    price: 899,
    stock_quantity: 10,
    rating: 4.6,
    image_url: "/samsung-galaxy-s24-phone.jpg",
    category: "Phones",
    created_at: new Date().toISOString(),
  },
  {
    id: "5",
    seller_id: "seller3",
    name: 'iPad Pro 12.9"',
    description: "Powerful tablet with M2 chip",
    price: 1299,
    stock_quantity: 6,
    rating: 4.8,
    image_url: "/ipad-pro-12-9-tablet.jpg",
    category: "Tablets",
    created_at: new Date().toISOString(),
  },
]

const mockSellers = [
  {
    id: "seller1",
    user_id: "demo-seller1", // Changed from "user-seller1" to match demo user ID
    store_name: "Tech Zone Pro",
    description: "Premium electronics retailer",
    rating: 4.7,
    total_sales: 342,
    status: "approved",
    created_at: new Date().toISOString(),
  },
  {
    id: "seller2",
    user_id: "demo-seller1",
    store_name: "Mobile Express",
    description: "Official mobile phone dealer",
    rating: 4.8,
    total_sales: 521,
    status: "approved",
    created_at: new Date().toISOString(),
  },
  {
    id: "seller3",
    user_id: "demo-seller1",
    store_name: "Apple Central",
    description: "Authorized Apple reseller",
    rating: 4.9,
    total_sales: 189,
    status: "approved",
    created_at: new Date().toISOString(),
  },
]

function initializeProducts() {
  if (typeof window === "undefined") return
  const existing = localStorage.getItem(PRODUCTS_STORAGE_KEY)
  if (!existing) {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(mockProducts))
  }
}

function initializeSellers() {
  if (typeof window === "undefined") return
  const existing = localStorage.getItem(SELLERS_STORAGE_KEY)
  if (!existing) {
    localStorage.setItem(SELLERS_STORAGE_KEY, JSON.stringify(mockSellers))
  }
}

export function getAllProducts(): any[] {
  if (typeof window === "undefined") return []
  initializeProducts()
  const data = localStorage.getItem(PRODUCTS_STORAGE_KEY)
  return data ? JSON.parse(data) : mockProducts
}

export function getProductById(id: string): any | null {
  return getAllProducts().find((p) => p.id === id) || null
}

export function getAllSellers(): any[] {
  if (typeof window === "undefined") return []
  initializeSellers()
  const data = localStorage.getItem(SELLERS_STORAGE_KEY)
  return data ? JSON.parse(data) : mockSellers
}

export function getSellerById(id: string): any | null {
  return getAllSellers().find((s) => s.id === id) || null
}

export function getSellerUserId(sellerId: string): string | null {
  const seller = getSellerById(sellerId)
  return seller ? seller.user_id : null
}

export function getCartItems(userId: string): any[] {
  if (typeof window === "undefined") return []
  const data = localStorage.getItem(`${CART_ITEMS_STORAGE_KEY}-${userId}`)
  return data ? JSON.parse(data) : []
}

export function addToCart(userId: string, productId: string, quantity = 1): void {
  const items = getCartItems(userId)
  const existingItem = items.find((i) => i.product_id === productId)

  if (existingItem) {
    existingItem.quantity += quantity
  } else {
    items.push({
      id: crypto.randomUUID?.() || Date.now().toString(),
      product_id: productId,
      quantity,
    })
  }

  localStorage.setItem(`${CART_ITEMS_STORAGE_KEY}-${userId}`, JSON.stringify(items))
}

export function removeFromCart(userId: string, itemId: string): void {
  const items = getCartItems(userId)
  const filtered = items.filter((i) => i.id !== itemId)
  localStorage.setItem(`${CART_ITEMS_STORAGE_KEY}-${userId}`, JSON.stringify(filtered))
}

export function clearCart(userId: string): void {
  localStorage.removeItem(`${CART_ITEMS_STORAGE_KEY}-${userId}`)
}

export function getOrders(userId: string, role: string): any[] {
  if (typeof window === "undefined") return []
  const data = localStorage.getItem(ORDERS_STORAGE_KEY)
  const orders = data ? JSON.parse(data) : []

  if (role === "buyer") {
    return orders.filter((o: any) => o.buyer_id === userId)
  } else if (role === "seller") {
    return orders.filter((o: any) => o.seller_id === userId)
  }
  return orders
}

export function createOrder(orderData: any): any {
  const orders = localStorage.getItem(ORDERS_STORAGE_KEY) ? JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY)!) : []

  const sellerUserId = getSellerUserId(orderData.seller_id) || orderData.seller_id

  const newOrder = {
    id: crypto.randomUUID?.() || Date.now().toString(),
    ...orderData,
    seller_id: sellerUserId, // Use the actual user ID instead of store ID
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    status: "pending",
  }

  orders.push(newOrder)
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders))
  return newOrder
}

export function updateOrder(orderId: string, updates: any): any {
  const orders = localStorage.getItem(ORDERS_STORAGE_KEY) ? JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY)!) : []

  const index = orders.findIndex((o: any) => o.id === orderId)
  if (index !== -1) {
    orders[index] = {
      ...orders[index],
      ...updates,
      updated_at: new Date().toISOString(),
    }
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders))
    return orders[index]
  }
  return null
}
