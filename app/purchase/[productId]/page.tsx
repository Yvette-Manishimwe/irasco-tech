"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useRouter, useParams } from "next/navigation"
import { useEffect, useState, useRef } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { productsAPI, ordersAPI, chatAPI } from "@/lib/api"
import { addToCart } from "@/lib/cart-utils"
import { useWebSocket } from "@/hooks/useWebSocket"
import { Send, ShoppingCart } from "lucide-react"

interface ChatMessage {
  id: string
  sender_id: string
  message: string
  timestamp: string
  sender_name: string
}

export default function PurchasePage() {
  const router = useRouter()
  const params = useParams()
  const productId = params.productId as string
  const [user, setUser] = useState<any>(null)
  const [product, setProduct] = useState<any>(null)
  const [seller, setSeller] = useState<any>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [messageText, setMessageText] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [negotiatedPrice, setNegotiatedPrice] = useState("")
  const [agreed, setAgreed] = useState(false)
  const [deliveryAddress, setDeliveryAddress] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [orderCreated, setOrderCreated] = useState(false)
  const [orderId, setOrderId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const orderCreatedRef = useRef(false) // Prevent multiple order creations
  
  // Use WebSocket for real-time chat
  const { isConnected, messages: wsMessages, sendMessage, connectionError } = useWebSocket(orderId)
  
  // Poll for order updates to get negotiated price when seller sets it
  useEffect(() => {
    if (!orderId) return
    
    const checkOrderPrice = async () => {
      try {
        const orderResponse = await ordersAPI.getById(orderId)
        const currentOrder = orderResponse.order
        if (currentOrder && currentOrder.negotiated_price) {
          const newPrice = Number(currentOrder.negotiated_price).toString()
          if (newPrice !== negotiatedPrice) {
            setNegotiatedPrice(newPrice)
            // If price was set and we haven't agreed yet, mark as agreed
            if (!agreed) {
              setAgreed(true)
            }
          }
        }
      } catch (error) {
        console.error('Error checking order price:', error)
      }
    }
    
    // Check every 3 seconds for price updates
    const interval = setInterval(checkOrderPrice, 3000)
    return () => clearInterval(interval)
  }, [orderId, negotiatedPrice, agreed])

  // Merge WebSocket messages with local state
  useEffect(() => {
    if (wsMessages.length > 0) {
      console.log('Merging WebSocket messages in purchase page:', wsMessages.length)
      // Format WebSocket messages
      const formattedWsMessages = wsMessages.map((wsMsg: any) => ({
        id: String(wsMsg.id || Date.now()),
        sender_id: String(wsMsg.sender_id),
        message: wsMsg.message,
        timestamp: wsMsg.created_at || wsMsg.timestamp || new Date().toISOString(),
        sender_name: wsMsg.sender_name || user?.full_name || 'Unknown',
      }))
      
      // Merge with existing messages, avoiding duplicates
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => String(m.id)))
        const newMessages = formattedWsMessages.filter((msg: any) => !existingIds.has(String(msg.id)))
        
        if (newMessages.length === 0) {
          console.log('No new messages to add')
          return prev
        }
        
        console.log('Adding', newMessages.length, 'new messages')
        
        // Remove temporary optimistic messages if we got the real one
        const filteredPrev = prev.filter(msg => {
          if (String(msg.id).startsWith('temp-')) {
            // Check if we have a real message with same content from same sender
            return !newMessages.some(newMsg => 
              String(newMsg.sender_id) === String(msg.sender_id) && 
              newMsg.message === msg.message &&
              Math.abs(new Date(newMsg.timestamp).getTime() - new Date(msg.timestamp).getTime()) < 5000
            )
          }
          return true
        })
        
        const merged = [...filteredPrev, ...newMessages].sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
        console.log('Total messages after merge:', merged.length)
        return merged
      })
    }
  }, [wsMessages, user])

  useEffect(() => {
    const loadProductAndCreateOrder = async () => {
      // Prevent multiple simultaneous calls
      if (orderCreatedRef.current) return
      
      const currentUser = getCurrentUser()
      if (!currentUser) {
        router.push(`/login?redirect=/purchase/${productId}`)
        return
      }
      setUser(currentUser)

      try {
        const response = await productsAPI.getById(productId)
        const p = response.product
        if (!p) {
          router.push("/")
          return
        }
        // Ensure price and stock_quantity are numbers
        const productWithNumbers = {
          ...p,
          price: Number(p.price),
          stock_quantity: Number(p.stock_quantity),
        }
        setProduct(productWithNumbers)
        // Seller info is included in product response
        setSeller({
          id: p.seller_id,
          store_name: p.store_name,
        })
        setNegotiatedPrice(productWithNumbers.price.toString())

        // Check if there's an existing pending order for this buyer + product
        try {
          const allOrders = await ordersAPI.getAll()
          const existingOrder = allOrders.orders.find(
            (o: any) => 
              o.product_id === productId && 
              o.buyer_id === currentUser.id && 
              (o.status === 'pending' || o.status === 'confirmed')
          )

          if (existingOrder) {
            console.log('Using existing order:', existingOrder.id)
            setOrderId(existingOrder.id)
            orderCreatedRef.current = true
            
            // Load existing messages
            try {
              const messagesResponse = await chatAPI.getMessages(existingOrder.id)
              console.log('Loaded messages from API:', messagesResponse.messages.length)
              const formattedMessages = messagesResponse.messages.map((msg: any) => ({
                id: String(msg.id),
                sender_id: String(msg.sender_id),
                message: msg.message,
                timestamp: msg.created_at,
                sender_name: msg.sender_name || 'Unknown',
              }))
              setMessages(formattedMessages)
            } catch (error) {
              console.error('Error loading messages:', error)
              setMessages([])
            }
          } else {
            // Create a new pending order only if none exists
            console.log('Creating new order for product:', productId)
            // Use actual delivery address and phone number if provided, otherwise use "TBD"
            const orderResponse = await ordersAPI.create({
              productId: productId,
              sellerId: p.seller_id,
              quantity: quantity || 1,
              negotiatedPrice: productWithNumbers.price,
              deliveryAddress: deliveryAddress || "TBD",
              phoneNumber: phoneNumber || "TBD",
            })
            const order = orderResponse.order
            setOrderId(order.id)
            orderCreatedRef.current = true
            
            // Load existing messages (should be empty for new order)
            try {
              const messagesResponse = await chatAPI.getMessages(order.id)
              console.log('Loaded messages from API:', messagesResponse.messages.length)
              const formattedMessages = messagesResponse.messages.map((msg: any) => ({
                id: String(msg.id),
                sender_id: String(msg.sender_id),
                message: msg.message,
                timestamp: msg.created_at,
                sender_name: msg.sender_name || 'Unknown',
              }))
              setMessages(formattedMessages)
            } catch (error) {
              console.error('Error loading messages:', error)
              setMessages([])
            }
          }
        } catch (error) {
          console.error('Error checking/creating order:', error)
          // Continue anyway - user can still view product
        }
      } catch (error) {
        console.error('Error loading product:', error)
        router.push("/")
      }
    }
    loadProductAndCreateOrder()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]) // Only depend on productId, not router

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSendMessage = async () => {
    if (!messageText.trim() || !orderId) return

    const messageToSend = messageText.trim()
    setMessageText("") // Clear input immediately for better UX

    // Optimistically add message to UI
    const optimisticMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      sender_id: user.id,
      message: messageToSend,
      timestamp: new Date().toISOString(),
      sender_name: user.full_name,
    }
    setMessages((prev) => [...prev, optimisticMessage])

    // Send via WebSocket if connected
    if (isConnected) {
      sendMessage(messageToSend)
    } else {
      // Fallback to API
      try {
        await chatAPI.sendMessage(orderId, messageToSend)
        // Reload messages to get the real one from database
        const messagesResponse = await chatAPI.getMessages(orderId)
        const formattedMessages = messagesResponse.messages.map((msg: any) => ({
          id: msg.id,
          sender_id: msg.sender_id,
          message: msg.message,
          timestamp: msg.created_at,
          sender_name: msg.sender_name,
        }))
        setMessages(formattedMessages)
      } catch (error) {
        console.error('Error sending message:', error)
        alert('Failed to send message. Please try again.')
        // Restore message text on error
        setMessageText(messageToSend)
        // Remove optimistic message
        setMessages((prev) => prev.filter(msg => msg.id !== optimisticMessage.id))
      }
    }
  }

  // Buyer no longer agrees on price - seller does that
  // This function is kept for backward compatibility but won't be used
  const handleAgreePrice = () => {
    // Buyer cannot agree on price - only seller can
    // Price is negotiated in chat and seller sets it
  }

  const handleAddToCartFromChat = async () => {
    if (user && productId) {
      try {
        await addToCart(productId, quantity)
        const cartMessage: ChatMessage = {
          id: Date.now().toString(),
          sender_id: user.id,
          message: `Added ${quantity} x ${product.name} to cart`,
          timestamp: new Date().toISOString(),
          sender_name: user.full_name,
        }
        const updatedMessages = [...messages, cartMessage]
        setMessages(updatedMessages)
      } catch (error) {
        console.error('Error adding to cart:', error)
        alert('Failed to add to cart')
      }
    }
  }

  const handleCreateOrder = async () => {
    if (!orderId) return
    
    const newPrice = Number.parseFloat(negotiatedPrice)
    try {
      // Update the existing order with final details
      await ordersAPI.update(orderId, {
        quantity: quantity,
        negotiated_price: newPrice,
        delivery_address: deliveryAddress,
        phone_number: phoneNumber,
        status: 'pending',
      })

      setOrderCreated(true)
    } catch (error) {
      console.error('Error updating order:', error)
      alert('Failed to create order. Please try again.')
    }
  }

  if (!user || !product) return null

  if (orderCreated) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-background">
          <div className="max-w-2xl mx-auto px-4 py-8">
            <Card className="p-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold mb-2">Order Awaiting Seller Confirmation</h1>
              <p className="text-muted-foreground mb-8">
                Your order has been created. The seller will review your delivery details and confirm. You'll receive a
                notification when they confirm.
              </p>

              <Card className="p-4 bg-muted/50 mb-8">
                <div className="text-left space-y-2">
                  <p className="font-bold">Order ID: {orderId}</p>
                  <p className="text-sm">Product: {product.name}</p>
                  <p className="text-sm">Quantity: {quantity}</p>
                  <p className="text-sm">Negotiated Price: ${negotiatedPrice}</p>
                  <p className="font-bold text-primary mt-2">
                    Total: ${(Number.parseFloat(negotiatedPrice) * quantity).toFixed(2)}
                  </p>
                </div>
              </Card>

              <Button onClick={() => router.push("/orders")} className="w-full">
                Go to My Orders
              </Button>
            </Card>
          </div>
        </main>
      </>
    )
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <h1 className="text-2xl font-bold mb-8">Negotiate & Purchase: {product.name}</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chat Section */}
            <div className="lg:col-span-2">
              <Card className="h-[600px] flex flex-col">
                <div className="border-b border-border p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2 className="font-bold text-lg">Chat with {seller?.store_name}</h2>
                      <p className="text-sm text-muted-foreground">Product: {product.name}</p>
                    </div>
                    {orderId && (
                      <div className="text-xs text-muted-foreground">
                        {isConnected ? (
                          <span className="text-green-600">● Connected</span>
                        ) : connectionError ? (
                          <span className="text-orange-600" title={connectionError}>● Using API</span>
                        ) : (
                          <span className="text-yellow-600">● Connecting...</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      <p className="font-medium">Start negotiating with the seller</p>
                      <p className="text-sm mt-2">Discuss the price and delivery details</p>
                    </div>
                  )}
                  {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.sender_id === user.id ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-xs px-4 py-2 rounded-lg ${
                          msg.sender_id === user.id ? "bg-primary text-primary-foreground" : "bg-muted"
                        }`}
                      >
                        <p className="text-sm font-medium">{msg.sender_name}</p>
                        <p className="text-sm">{msg.message}</p>
                        <p className="text-xs opacity-70 mt-1">{new Date(msg.timestamp).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="border-t border-border p-4">
                  <div className="flex gap-2">
                    <Input
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === "Enter") handleSendMessage()
                      }}
                      placeholder="Type your message..."
                    />
                    <Button onClick={handleSendMessage} size="icon" disabled={!messageText.trim()}>
                      <Send className="w-4 h-4" />
                    </Button>
                    <Button
                      onClick={handleAddToCartFromChat}
                      variant="outline"
                      size="icon"
                      title="Add to Cart"
                    >
                      <ShoppingCart className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            </div>

            {/* Order Details & Checkout */}
            <div className="space-y-4">
              <Card className="p-6">
                <h3 className="font-bold mb-4">Product Details</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Product</p>
                    <p className="font-medium">{product.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Original Price</p>
                    <p className="font-medium">${product.price.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Stock Available</p>
                    <p className="font-medium text-green-600">{product.stock_quantity} units</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="font-bold mb-4">Order Information</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium mb-2">Quantity</label>
                    <Input
                      type="number"
                      min="1"
                      max={product.stock_quantity}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number.parseInt(e.target.value) || 1))}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Delivery Address</label>
                    <Input
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Enter your address"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Phone Number</label>
                    <Input
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Your contact number"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground pt-2 border-t">
                    💬 <strong>Price Negotiation:</strong> Discuss the price with the seller in the chat. 
                    The seller will set the final agreed price after negotiation.
                  </p>
                </div>
              </Card>

              {agreed && orderId && (
                <Card className="p-6 bg-green-50 border-green-200">
                  <h3 className="font-bold mb-4 text-green-800">Price Agreed! ✓</h3>
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between">
                      <span className="text-sm">Negotiated Price:</span>
                      <span className="font-medium">${negotiatedPrice}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Quantity:</span>
                      <span className="font-medium">{quantity}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2 font-bold text-green-700">
                      <span>Total:</span>
                      <span>${(Number.parseFloat(negotiatedPrice) * quantity).toFixed(2)}</span>
                    </div>
                  </div>
                  <Button 
                    onClick={async () => {
                      // Update order with delivery info before navigating
                      if (deliveryAddress && phoneNumber && deliveryAddress.trim() !== "" && phoneNumber.trim() !== "") {
                        try {
                          await ordersAPI.update(orderId, {
                            delivery_address: deliveryAddress,
                            phone_number: phoneNumber,
                          })
                        } catch (error) {
                          console.error('Error updating delivery info:', error)
                          alert('Failed to save delivery information. Please try again.')
                          return
                        }
                      }
                      router.push(`/orders/${orderId}/chat`)
                    }} 
                    className="w-full bg-green-600 hover:bg-green-700"
                    disabled={!deliveryAddress || !phoneNumber || deliveryAddress.trim() === "" || phoneNumber.trim() === ""}
                  >
                    Continue to Order
                  </Button>
                  {(!deliveryAddress || !phoneNumber || deliveryAddress.trim() === "" || phoneNumber.trim() === "") && (
                    <p className="text-xs text-red-600 mt-2 text-center">
                      Please fill in delivery address and phone number above
                    </p>
                  )}
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
