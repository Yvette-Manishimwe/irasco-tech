"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useRouter, useParams } from "next/navigation"
import { useEffect, useState, useRef } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { ordersAPI, chatAPI } from "@/lib/api"
import { useWebSocket } from "@/hooks/useWebSocket"
import { Send } from "lucide-react"

interface ChatMessage {
  id: string
  sender_id: string
  message: string
  timestamp: string
  sender_name: string
}

export default function OrderChatPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.id as string
  const [user, setUser] = useState<any>(null)
  const [order, setOrder] = useState<any>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [messageText, setMessageText] = useState("")
  const [negotiatedPrice, setNegotiatedPrice] = useState("")
  const [agreed, setAgreed] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const hasReloadedRef = useRef(false)

  // Use WebSocket for real-time chat
  const { isConnected, messages: wsMessages, sendMessage, connectionError } = useWebSocket(orderId)

  // Reload messages when WebSocket connects (to get any messages sent while disconnected)
  // Only reload once when first connecting, and only if we don't already have messages
  useEffect(() => {
    if (isConnected && orderId && user && messages.length === 0 && !hasReloadedRef.current) {
      console.log('WebSocket connected, reloading messages for order:', orderId, '(no messages in state yet)')
      hasReloadedRef.current = true
      const reloadMessages = async () => {
        try {
          const messagesResponse = await chatAPI.getMessages(orderId)
          console.log('Reloaded messages after WebSocket connect:', messagesResponse.messages.length)
          if (messagesResponse.messages.length > 0) {
            const formattedMessages = messagesResponse.messages.map((msg: any) => ({
              id: String(msg.id),
              sender_id: String(msg.sender_id),
              message: msg.message,
              timestamp: msg.created_at,
              sender_name: msg.sender_name || 'Unknown',
            }))
            setMessages(formattedMessages)
          }
        } catch (error) {
          console.error('Error reloading messages after WebSocket connect:', error)
        }
      }
      // Small delay to ensure order room is joined
      setTimeout(reloadMessages, 1000)
    }
  }, [isConnected, orderId, user, messages.length])

  useEffect(() => {
    const loadOrderAndMessages = async () => {
      const currentUser = getCurrentUser()
      if (!currentUser) {
        router.push("/login")
        return
      }
      setUser(currentUser)
      console.log('Loading order and messages for user:', currentUser.role, currentUser.id, 'order:', orderId)

      try {
        // Load order
        console.log('Loading order:', orderId)
        const orderResponse = await ordersAPI.getById(orderId)
        const foundOrder = orderResponse.order
        if (foundOrder) {
          console.log('Order loaded successfully:', foundOrder.id, 'Buyer:', foundOrder.buyer_id, 'Seller:', foundOrder.seller_id)
          setOrder(foundOrder)
          setNegotiatedPrice(Number(foundOrder.negotiated_price).toString())

          // Load messages from API
          try {
            const messagesResponse = await chatAPI.getMessages(orderId)
            console.log('Loaded messages from API:', messagesResponse.messages.length, 'messages')
            if (messagesResponse.messages.length > 0) {
              console.log('Messages:', messagesResponse.messages.map((m: any) => ({
                id: m.id,
                sender: m.sender_id,
                message: m.message.substring(0, 50),
              })))
            }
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
          console.error('Order not found in response')
          router.push("/orders")
        }
      } catch (error: any) {
        console.error('Error loading order:', error.message, 'Order ID:', orderId)
        alert(`Error loading order: ${error.message}. Please try again.`)
        router.push("/orders")
      }
    }
    loadOrderAndMessages()
  }, [orderId, router])

  // Merge WebSocket messages with API-loaded messages
  useEffect(() => {
    if (wsMessages.length > 0) {
      console.log('🔄 Merging WebSocket messages:', wsMessages.length, 'for order:', orderId, 'User role:', user?.role)
      const formattedWsMessages = wsMessages.map((wsMsg: any) => ({
        id: String(wsMsg.id || Date.now()),
        sender_id: String(wsMsg.sender_id),
        message: wsMsg.message,
        timestamp: wsMsg.created_at || wsMsg.timestamp || new Date().toISOString(),
        sender_name: wsMsg.sender_name || 'Unknown',
      }))
      
      console.log('Formatted WebSocket messages:', formattedWsMessages.map(m => ({ id: m.id, sender: m.sender_id, msg: m.message.substring(0, 30) })))
      
      setMessages((prev) => {
        console.log('Current messages in state:', prev.length, prev.map(m => ({ id: m.id, msg: m.message.substring(0, 20) })))
        const existingIds = new Set(prev.map((m) => String(m.id)))
        const newMessages = formattedWsMessages.filter((msg: any) => !existingIds.has(String(msg.id)))
        
        if (newMessages.length === 0) {
          console.log('⚠️ No new messages to add from WebSocket (all already exist)')
          return prev
        }
        
        console.log('✅ Adding', newMessages.length, 'new messages from WebSocket:', newMessages.map(m => m.message.substring(0, 20)))
        
        // Remove temporary optimistic messages if we got the real one
        const filteredPrev = prev.filter(msg => {
          if (String(msg.id).startsWith('temp-')) {
            // Check if we have a real message with same content from same sender
            const shouldRemove = newMessages.some(newMsg => 
              String(newMsg.sender_id) === String(msg.sender_id) && 
              newMsg.message === msg.message &&
              Math.abs(new Date(newMsg.timestamp).getTime() - new Date(msg.timestamp).getTime()) < 5000
            )
            if (shouldRemove) {
              console.log('Removing temp message:', msg.id, 'because we have real one')
            }
            return !shouldRemove
          }
          return true
        })
        
        const merged = [...filteredPrev, ...newMessages].sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
        console.log('📊 Total messages after merge:', merged.length, merged.map(m => ({ id: m.id, sender: m.sender_id, msg: m.message.substring(0, 20) })))
        return merged
      })
    } else {
      console.log('No WebSocket messages to merge (wsMessages.length =', wsMessages.length, ')')
    }
  }, [wsMessages, orderId, user])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSendMessage = async () => {
    if (!messageText.trim() || !orderId) return

    const messageToSend = messageText.trim()
    setMessageText("") // Clear input immediately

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
      console.log('Sending message via WebSocket:', messageToSend, 'to order:', orderId)
      sendMessage(messageToSend)
    } else {
      console.log('WebSocket not connected, using API fallback')
      // Fallback to API
      try {
        await chatAPI.sendMessage(orderId, messageToSend)
        // Reload messages to get the real one from database
        const messagesResponse = await chatAPI.getMessages(orderId)
        console.log('Reloaded messages from API:', messagesResponse.messages.length)
        const formattedMessages = messagesResponse.messages.map((msg: any) => ({
          id: String(msg.id),
          sender_id: String(msg.sender_id),
          message: msg.message,
          timestamp: msg.created_at,
          sender_name: msg.sender_name || 'Unknown',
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

  const handleAgreePrice = async () => {
    const newPrice = Number.parseFloat(negotiatedPrice)
    if (newPrice > 0 && order && user.role === 'seller') {
      try {
        await ordersAPI.update(orderId, {
          negotiated_price: newPrice,
          total_price: newPrice * order.quantity,
        })
        setOrder({
          ...order,
          negotiated_price: newPrice,
          total_price: newPrice * order.quantity,
        })
        setAgreed(true)

        // Send message via chat to notify buyer
        const confirmMessage = `✅ Price agreed: $${newPrice.toFixed(2)}. You can now proceed with the order.`
        if (isConnected) {
          sendMessage(confirmMessage)
        } else {
          await chatAPI.sendMessage(orderId, confirmMessage)
          // Reload messages
          const messagesResponse = await chatAPI.getMessages(orderId)
          const formattedMessages = messagesResponse.messages.map((msg: any) => ({
            id: String(msg.id),
            sender_id: String(msg.sender_id),
            message: msg.message,
            timestamp: msg.created_at,
            sender_name: msg.sender_name || 'Unknown',
          }))
          setMessages(formattedMessages)
        }
      } catch (error: any) {
        console.error('Error updating order:', error)
        const errorMessage = error?.message || 'Failed to update price. Please try again.'
        alert(errorMessage)
      }
    }
  }

  const handleConfirmOrder = async () => {
    try {
      if (user.role === 'seller') {
        // Seller confirms the order
        await ordersAPI.update(orderId, { status: "confirmed" })
        setOrder({ ...order, status: "confirmed" })

        // Send confirmation message
        const confirmMessage = "✅ Order confirmed! Recording payment details..."
        if (isConnected) {
          sendMessage(confirmMessage)
        } else {
          await chatAPI.sendMessage(orderId, confirmMessage)
        }
        
        // Redirect to payment page to record payment method
        router.push(`/seller/payment/${orderId}`)
      } else if (user.role === 'buyer') {
        // Buyer confirms and proceeds to payment
        await ordersAPI.update(orderId, { status: "confirmed" })
        setOrder({ ...order, status: "confirmed" })

        // Send confirmation message
        const confirmMessage = "Order confirmed! Proceeding to payment."
        if (isConnected) {
          sendMessage(confirmMessage)
        } else {
          await chatAPI.sendMessage(orderId, confirmMessage)
        }

        setTimeout(() => {
          router.push(`/orders/${orderId}/receipt`)
        }, 2000)
      }
    } catch (error) {
      console.error('Error confirming order:', error)
      alert('Failed to confirm order. Please try again.')
    }
  }

  if (!user || !order) return null

  const isBuyer = user.role === "buyer"

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chat Section */}
            <div className="lg:col-span-2">
              <Card className="h-[600px] flex flex-col">
                <div className="border-b border-border p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2 className="font-bold text-lg">
                        Chat with {isBuyer ? order.store_name || "Seller" : order.buyer_name || "Buyer"}
                      </h2>
                      <p className="text-sm text-muted-foreground">Order: {orderId}</p>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {isConnected ? (
                        <span className="text-green-600">● Connected</span>
                      ) : connectionError ? (
                        <span className="text-orange-600" title={connectionError}>● Using API</span>
                      ) : (
                        <span className="text-yellow-600">● Connecting...</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.sender_id === user.id ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-xs px-4 py-2 rounded-lg ${
                          msg.sender_id === user.id ? "bg-primary text-primary-foreground" : "bg-muted"
                        }`}
                      >
                        <p className="text-sm font-medium">{msg.sender_name}</p>
                        <p>{msg.message}</p>
                        <p className="text-xs opacity-70 mt-1">{new Date(msg.timestamp).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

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
                  </div>
                </div>
              </Card>
            </div>

            {/* Order Details & Negotiation */}
            <div className="space-y-4">
              <Card className="p-6">
                <h3 className="font-bold mb-4">Order Details</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Product</p>
                    <p className="font-medium">{order.product_name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Quantity</p>
                    <p className="font-medium">{order.quantity}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Negotiated Price</p>
                    <p className="font-medium text-lg">
                      {order.negotiated_price ? `$${Number(order.negotiated_price).toFixed(2)}` : "Not set yet"}
                    </p>
                    {agreed && (
                      <p className="text-xs text-green-600 mt-1">✅ Price agreed by seller</p>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Delivery Address</p>
                    <p className="font-medium text-sm">{order.delivery_address}</p>
                  </div>
                </div>
              </Card>

              {/* Price Negotiation - Only for Seller */}
              {!isBuyer && order.status === "pending" && (
                <Card className="p-6">
                  <h3 className="font-bold mb-4">Set Negotiated Price</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-2">Negotiated Price</label>
                      <div className="flex gap-2">
                        <span className="flex items-center">$</span>
                        <Input
                          type="number"
                          value={negotiatedPrice}
                          onChange={(e) => setNegotiatedPrice(e.target.value)}
                          disabled={agreed}
                          step="0.01"
                          placeholder="Enter agreed price"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        After negotiating in chat, set the final agreed price here
                      </p>
                    </div>
                    {!agreed && (
                      <Button onClick={handleAgreePrice} className="w-full" disabled={!negotiatedPrice || agreed}>
                        Agree on Price
                      </Button>
                    )}
                  </div>

                  {agreed && (
                    <div className="mt-4 pt-4 border-t border-border">
                      <p className="text-sm text-green-600 mb-2">✅ Price agreed! Buyer has been notified.</p>
                      <p className="text-sm text-muted-foreground mb-2">Final Total</p>
                      <p className="text-2xl font-bold text-primary mb-4">${Number(order.total_price).toFixed(2)}</p>
                      
                      {/* Delivery Address Confirmation */}
                      {order.delivery_address && order.delivery_address !== "TBD" ? (
                        <div className="mt-4 space-y-2">
                          <p className="text-sm font-medium">Delivery Address:</p>
                          <p className="text-sm text-muted-foreground">{order.delivery_address}</p>
                          <p className="text-sm font-medium">Phone Number:</p>
                          <p className="text-sm text-muted-foreground">{order.phone_number}</p>
                          <Button 
                            onClick={handleConfirmOrder} 
                            className="w-full mt-4"
                          >
                            Confirm Order & Delivery Details
                          </Button>
                        </div>
                      ) : (
                        <div className="mt-4">
                          <p className="text-sm text-muted-foreground mb-2">
                            Waiting for buyer to provide delivery address...
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              )}

              {/* Buyer View - Show agreed price status */}
              {isBuyer && order.status === "pending" && (
                <Card className="p-6">
                  <h3 className="font-bold mb-4">Price Status</h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Negotiated Price</p>
                      <p className="font-medium text-lg">
                        {order.negotiated_price ? `$${Number(order.negotiated_price).toFixed(2)}` : "Negotiating in chat..."}
                      </p>
                      {order.negotiated_price && (
                        <p className="text-xs text-green-600 mt-1">✅ Price agreed by seller</p>
                      )}
                    </div>
                    {order.negotiated_price && (
                      <div className="pt-2 border-t">
                        <p className="text-sm text-muted-foreground mb-2">Final Total</p>
                        <p className="text-2xl font-bold text-primary mb-4">${Number(order.total_price).toFixed(2)}</p>
                        <Button onClick={handleConfirmOrder} className="w-full">
                          Confirm & Proceed
                        </Button>
                      </div>
                    )}
                    {!order.negotiated_price && (
                      <p className="text-xs text-muted-foreground">
                        💬 The seller will set the final price after negotiation in the chat.
                      </p>
                    )}
                  </div>
                </Card>
              )}

              {order.status === "confirmed" && (
                <Card className="p-6 bg-green-50">
                  <p className="text-green-700 font-medium">✅ Order Confirmed!</p>
                  {isBuyer ? (
                    <p className="text-sm text-green-600 mt-2">Proceeding to receipt and payment...</p>
                  ) : (
                    <p className="text-sm text-green-600 mt-2">Buyer can now proceed to payment.</p>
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
