import { WebSocketServer, WebSocket } from 'ws'
import { verifyToken } from '../lib/jwt'
import { query } from '../lib/db'

interface ClientConnection {
  ws: WebSocket
  userId: string
  orderIds: Set<string>
}

const clients = new Map<string, ClientConnection>()

export function createWebSocketServer(port: number = 4000) {
  const wss = new WebSocketServer({ port })

  wss.on('connection', (ws: WebSocket) => {
    console.log('New raw connection established');
    let clientId: string | null = null
    let userId: string | null = null

    ws.on('message', async (raw) => {
      try {
        const data = JSON.parse(raw.toString())

        /* ---------- AUTHENTICATION ---------- */
        if (data.type === 'authenticate') {
          let payload: any
          try {
            const token = data.token?.startsWith('Bearer ') 
              ? data.token.replace('Bearer ', '') 
              : data.token;

            if (!token) throw new Error("No token provided");

            payload = verifyToken(token);
            console.log('Decoded Payload:', payload); // Debugging line
          } catch (err: any) {
            console.error('Auth failure:', err?.message || err);
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid token' }))
            ws.close(1008, 'Authentication failed')
            return
          }

          // Check both userId (your payload) and id/sub (standard JWT keys)
          const validatedUserId = payload?.userId || payload?.id || payload?.sub;

          if (!validatedUserId) {
            console.error('Auth failure: No userId found in payload keys:', Object.keys(payload));
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid payload' }))
            ws.close(1008, 'Authentication failed')
            return
          }

          userId = validatedUserId;
          clientId = `${userId}-${Date.now()}`;

          clients.set(clientId, {
            ws,
            userId: validatedUserId,
            orderIds: new Set(),
          });

          console.log(`User ${userId} authenticated successfully`);
          ws.send(JSON.stringify({ type: 'authenticated', userId, clientId }));
          return
        }

        /* ---------- AUTH GUARD ---------- */
        if (!userId || !clientId) {
          ws.close(1008, 'Not authenticated');
          return
        }

        /* ---------- JOIN ORDER ---------- */
        if (data.type === 'join_order') {
          const orderIdToJoin = data.orderId
          console.log(`User ${userId} (client ${clientId}) joining order: ${orderIdToJoin}`)
          
          const orderResult = await query(
            `SELECT id FROM orders WHERE id = $1`,
            [orderIdToJoin]
          )

          if (!orderResult.rows.length) {
            console.error(`Order ${orderIdToJoin} not found`)
            ws.send(JSON.stringify({ type: 'error', message: 'Order not found' }))
            return
          }

          const client = clients.get(clientId)
          if (client) {
            client.orderIds.add(orderIdToJoin)
            console.log(`✅ User ${userId} joined order ${orderIdToJoin}. Total orders for this client: ${client.orderIds.size}`)
            ws.send(JSON.stringify({ type: 'joined', orderId: orderIdToJoin }))
          } else {
            console.error(`Client ${clientId} not found in clients map`)
            ws.send(JSON.stringify({ type: 'error', message: 'Client not found' }))
          }
          return
        }

        /* ---------- SEND MESSAGE ---------- */
        if (data.type === 'send_message') {
          const { orderId, message } = data
          if (!message?.trim()) return

          // Get order details to determine receiver
          const orderResult = await query(
            `SELECT buyer_id, seller_id 
             FROM orders o
             JOIN seller_profiles sp ON o.seller_id = sp.id
             WHERE o.id = $1`,
            [orderId]
          )

          if (!orderResult.rows.length) {
            ws.send(JSON.stringify({ type: 'error', message: 'Order not found' }))
            return
          }

          const order = orderResult.rows[0]
          const sellerUserIdResult = await query(
            'SELECT user_id FROM seller_profiles WHERE id = $1',
            [order.seller_id]
          )
          const sellerUserId = sellerUserIdResult.rows[0]?.user_id

          // Determine receiver: if sender is buyer, receiver is seller; if sender is seller, receiver is buyer
          const receiverId = order.buyer_id === userId ? sellerUserId : order.buyer_id

          if (!receiverId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid order configuration' }))
            return
          }

          // Save message to database with receiver_id
          const saved = await query(
            `INSERT INTO chat_messages (order_id, sender_id, receiver_id, message)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [orderId, userId, receiverId, message.trim()]
          )

          // Get sender name
          const senderResult = await query(
            'SELECT full_name FROM users WHERE id = $1',
            [userId]
          )

          const messageToSend = {
            ...saved.rows[0],
            sender_name: senderResult.rows[0]?.full_name || 'Unknown',
          }

          console.log(`Broadcasting message to clients for order ${orderId}`)
          console.log(`Total clients: ${clients.size}, Clients with this order: ${Array.from(clients.values()).filter(c => c.orderIds.has(orderId)).length}`)
          
          // Broadcast to all clients connected to this order
          let sentCount = 0
          clients.forEach((c, clientId) => {
            const hasOrder = c.orderIds.has(orderId)
            const isOpen = c.ws.readyState === WebSocket.OPEN
            console.log(`Client ${clientId} (user ${c.userId}): hasOrder=${hasOrder}, isOpen=${isOpen}`)
            
            if (hasOrder && isOpen) {
              try {
                const payload = {
                  type: 'new_message',
                  orderId,
                  message: messageToSend,
                }
                c.ws.send(JSON.stringify(payload))
                sentCount++
                console.log(`✅ Sent message to client ${clientId} (user ${c.userId}) for order ${orderId}`)
              } catch (err) {
                console.error(`❌ Error sending to client ${clientId} (user ${c.userId}):`, err)
              }
            } else if (hasOrder && !isOpen) {
              console.warn(`⚠️ Client ${clientId} has order but WebSocket is not open (state: ${c.ws.readyState})`)
            }
          })
          console.log(`📤 Message broadcast complete: ${sentCount} clients notified out of ${Array.from(clients.values()).filter(c => c.orderIds.has(orderId)).length} clients with this order`)
        }
      } catch (err) {
        console.error('WS logic error:', err)
        ws.close(1011, 'Internal error')
      }
    })

    ws.on('close', () => {
      if (clientId) clients.delete(clientId)
    })
  })

  console.log(`WebSocket server running on port ${port}`)
  return wss
}