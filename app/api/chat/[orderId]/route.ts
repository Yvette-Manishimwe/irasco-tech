import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { query } from '@/lib/db'

// Get chat messages for an order
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> | { orderId: string } }
) {
  try {
    const user = requireAuth(request)
    const { orderId } = await Promise.resolve(params)

    // Verify user has access to this order
    const orderResult = await query(
      `SELECT buyer_id, seller_id 
       FROM orders o
       JOIN seller_profiles sp ON o.seller_id = sp.id
       WHERE o.id = $1`,
      [orderId]
    )

    if (orderResult.rows.length === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const order = orderResult.rows[0]
    const sellerUserId = await query(
      'SELECT user_id FROM seller_profiles WHERE id = $1',
      [order.seller_id]
    )

    // Check if user is buyer or seller
    const hasAccess = 
      order.buyer_id === user.userId || 
      sellerUserId.rows[0]?.user_id === user.userId

    if (!hasAccess) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const messagesResult = await query(
      `SELECT 
        cm.id,
        cm.sender_id,
        cm.receiver_id,
        cm.message,
        cm.created_at,
        u.full_name as sender_name
      FROM chat_messages cm
      JOIN users u ON cm.sender_id = u.id
      WHERE cm.order_id = $1
      ORDER BY cm.created_at ASC`,
      [orderId]
    )

    return NextResponse.json({ messages: messagesResult.rows })
  } catch (error: any) {
    console.error('Get chat messages error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Send a chat message (for WebSocket fallback)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> | { orderId: string } }
) {
  try {
    const user = requireAuth(request)
    const { message } = await request.json()
    const { orderId } = await Promise.resolve(params)

    if (!message || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    // Verify user has access to this order
    const orderResult = await query(
      `SELECT buyer_id, seller_id 
       FROM orders o
       JOIN seller_profiles sp ON o.seller_id = sp.id
       WHERE o.id = $1`,
      [orderId]
    )

    if (orderResult.rows.length === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const order = orderResult.rows[0]
    const sellerUserId = await query(
      'SELECT user_id FROM seller_profiles WHERE id = $1',
      [order.seller_id]
    )

    // Determine receiver
    const receiverId = 
      order.buyer_id === user.userId 
        ? sellerUserId.rows[0]?.user_id 
        : order.buyer_id

    if (!receiverId) {
      return NextResponse.json({ error: 'Invalid order' }, { status: 400 })
    }

    const result = await query(
      `INSERT INTO chat_messages (order_id, sender_id, receiver_id, message)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [orderId, user.userId, receiverId, message.trim()]
    )

    return NextResponse.json({ message: result.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('Send message error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
