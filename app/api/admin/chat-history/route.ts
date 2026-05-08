import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { query } from '@/lib/db'

// Get all chat messages for admin
export async function GET(request: NextRequest) {
  try {
    const user = requireAuth(request)
    
    // Only admin can access this
    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Get all chat messages with order, buyer, and seller information
    const messagesResult = await query(
      `SELECT 
        cm.id,
        cm.order_id,
        cm.sender_id,
        cm.receiver_id,
        cm.message,
        cm.created_at,
        u_sender.full_name as sender_name,
        u_sender.role as sender_role,
        u_receiver.full_name as receiver_name,
        u_receiver.role as receiver_role,
        o.buyer_id,
        o.seller_id,
        o.status as order_status,
        o.created_at as order_created_at,
        p.name as product_name,
        p.image_url as product_image,
        sp.store_name,
        u_buyer.full_name as buyer_name,
        u_buyer.email as buyer_email,
        u_seller_user.full_name as seller_name,
        u_seller_user.email as seller_email
      FROM chat_messages cm
      JOIN users u_sender ON cm.sender_id = u_sender.id
      JOIN users u_receiver ON cm.receiver_id = u_receiver.id
      JOIN orders o ON cm.order_id = o.id
      JOIN products p ON o.product_id = p.id
      JOIN seller_profiles sp ON o.seller_id = sp.id
      JOIN users u_buyer ON o.buyer_id = u_buyer.id
      JOIN users u_seller_user ON sp.user_id = u_seller_user.id
      ORDER BY cm.created_at DESC
      LIMIT 1000`
    )

    // Group messages by order_id
    const messagesByOrder: Record<string, any[]> = {}
    
    messagesResult.rows.forEach((msg: any) => {
      const orderId = msg.order_id
      if (!messagesByOrder[orderId]) {
        messagesByOrder[orderId] = []
      }
      messagesByOrder[orderId].push({
        id: msg.id,
        sender_id: msg.sender_id,
        receiver_id: msg.receiver_id,
        sender_name: msg.sender_name,
        sender_role: msg.sender_role,
        receiver_name: msg.receiver_name,
        receiver_role: msg.receiver_role,
        message: msg.message,
        created_at: msg.created_at,
        timestamp: msg.created_at,
      })
    })

    // Create order summaries with messages
    const ordersWithMessages = Object.keys(messagesByOrder).map((orderId) => {
      const firstMsg = messagesResult.rows.find((m: any) => m.order_id === orderId)
      return {
        order_id: orderId,
        product_name: firstMsg?.product_name,
        product_image: firstMsg?.product_image,
        buyer_name: firstMsg?.buyer_name,
        buyer_email: firstMsg?.buyer_email,
        seller_name: firstMsg?.seller_name,
        seller_email: firstMsg?.seller_email,
        store_name: firstMsg?.store_name,
        order_status: firstMsg?.order_status,
        order_created_at: firstMsg?.order_created_at,
        message_count: messagesByOrder[orderId].length,
        messages: messagesByOrder[orderId].sort((a, b) => 
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ),
      }
    })

    return NextResponse.json({ 
      conversations: ordersWithMessages,
      total_messages: messagesResult.rows.length 
    })
  } catch (error: any) {
    console.error('Get chat history error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
