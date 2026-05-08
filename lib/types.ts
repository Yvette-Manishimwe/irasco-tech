export interface Product {
  id: string
  seller_id: string
  name: string
  description: string
  price: number
  stock_quantity: number
  rating: number
  image_url: string
  category: string
  created_at: string
}

export interface CartItem {
  id: string
  product_id: string
  quantity: number
  product: Product
}

export interface Order {
  id: string
  buyer_id: string
  seller_id: string
  product_id: string
  quantity: number
  negotiated_price: number
  total_price: number
  delivery_address: string
  phone_number: string
  status: "pending" | "confirmed" | "shipped" | "delivered" | "cancelled"
  created_at: string
  updated_at: string
  product?: Product
  seller?: any
}

export interface ChatMessage {
  id: string
  order_id: string
  sender_id: string
  receiver_id: string
  message: string
  created_at: string
}

export interface SellerProfile {
  id: string
  user_id: string
  store_name: string
  description: string
  rating: number
  total_sales: number
  status: "pending" | "approved" | "rejected"
  created_at: string
}
