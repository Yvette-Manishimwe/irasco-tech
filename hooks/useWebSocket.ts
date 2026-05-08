import { useEffect, useRef, useState, useCallback } from 'react'
import { getCurrentUser } from '@/lib/auth-api'

export function useWebSocket(orderId: string | null) {
  const [isConnected, setIsConnected] = useState(false)
  const [messages, setMessages] = useState<any[]>([])
  const [connectionError, setConnectionError] = useState<string | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>()
  const reconnectAttemptsRef = useRef(0)
  const maxReconnectAttempts = 5

  const connect = useCallback(() => {
    if (!orderId) return
    if (wsRef.current?.readyState === WebSocket.OPEN || wsRef.current?.readyState === WebSocket.CONNECTING) return

    const user = getCurrentUser()
    if (!user?.token) {
      setConnectionError('Not authenticated')
      return
    }

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000'
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      console.log('WebSocket opened for order:', orderId)
      setIsConnected(true)
      setConnectionError(null)
      reconnectAttemptsRef.current = 0
      console.log('Sending authentication token...')
      ws.send(JSON.stringify({ type: 'authenticate', token: user.token }))
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'authenticated') {
          console.log('Authenticated, joining order room:', orderId)
          ws.send(JSON.stringify({ type: 'join_order', orderId }))
        } else if (data.type === 'joined') {
          console.log('✅ Successfully joined order room:', orderId)
        } else if (data.type === 'new_message') {
          // Add the message to the messages array
          console.log('📨 Received new message via WebSocket:', {
            orderId: data.orderId,
            messageId: data.message?.id,
            senderId: data.message?.sender_id,
            message: data.message?.message?.substring(0, 50),
            currentOrderId: orderId
          })
          const message = data.message
          
          // Only process if this message is for the current order
          if (data.orderId && data.orderId !== orderId) {
            console.log('⚠️ Message is for different order (', data.orderId, 'vs', orderId, '), ignoring')
            return
          }
          
          setMessages(prev => {
            console.log('Current messages in WebSocket hook:', prev.length)
            // Check if message already exists (avoid duplicates)
            const exists = prev.some(msg => String(msg.id) === String(message.id))
            if (exists) {
              console.log('⚠️ Message already exists in WebSocket hook, skipping:', message.id)
              return prev
            }
            console.log('✅ Adding new message to WebSocket hook state:', message.message?.substring(0, 50))
            // Ensure message has all required fields
            const formattedMessage = {
              id: String(message.id),
              sender_id: String(message.sender_id),
              message: message.message,
              timestamp: message.created_at || message.timestamp || new Date().toISOString(),
              sender_name: message.sender_name || 'Unknown',
            }
            const updated = [...prev, formattedMessage]
            console.log('📊 Total messages in WebSocket hook after adding:', updated.length)
            return updated
          })
        } else if (data.type === 'error') {
          setConnectionError(data.message)
          console.error('WebSocket error:', data.message)
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error)
      }
    }

    ws.onclose = (event) => {
      setIsConnected(false)
      wsRef.current = null
      
      // Stop reconnecting if it was intentional or a fatal auth error
      if (event.code === 1000 || event.code === 1008) return

      if (reconnectAttemptsRef.current < maxReconnectAttempts) {
        reconnectAttemptsRef.current++
        reconnectTimeoutRef.current = setTimeout(connect, 3000 * reconnectAttemptsRef.current)
      }
    }
  }, [orderId])

  useEffect(() => {
    if (orderId) {
      connect()
    }
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current)
      if (wsRef.current) {
        wsRef.current.close(1000)
        wsRef.current = null
      }
    }
  }, [orderId, connect])

  const sendMessage = (message: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'send_message', orderId, message }))
    }
  }

  return { isConnected, messages, sendMessage, connectionError }
}