import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { query } from '@/lib/db'

// Get orders
export async function GET(request: NextRequest) {
  try {
    const user = requireAuth(request)
    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')

    let sql = `
      SELECT 
        o.id,
        o.buyer_id,
        o.seller_id,
        o.product_id,
        o.quantity,
        o.negotiated_price,
        o.total_price,
        o.delivery_address,
        o.phone_number,
        o.status,
        o.payment_info,
        o.delivery_charges,
        o.created_at,
        o.updated_at,
        p.name as product_name,
        p.image_url as product_image,
        sp.store_name,
        u.full_name as buyer_name
      FROM orders o
      JOIN products p ON o.product_id = p.id
      JOIN seller_profiles sp ON o.seller_id = sp.id
      LEFT JOIN users u ON o.buyer_id = u.id
      WHERE 1=1
    `
    const params: any[] = []
    let paramCount = 1

    if (user.role === 'buyer') {
      sql += ` AND o.buyer_id = $${paramCount}`
      params.push(user.userId)
      paramCount++
    } else if (user.role === 'seller') {
      sql += ` AND sp.user_id = $${paramCount}`
      params.push(user.userId)
      paramCount++
    }
    // Admin can see all orders (no filter)

    if (status) {
      sql += ` AND o.status = $${paramCount}`
      params.push(status)
      paramCount++
    }

    sql += ' ORDER BY o.created_at DESC'

    const result = await query(sql, params)
    return NextResponse.json({ orders: result.rows })
  } catch (error: any) {
    console.error('Get orders error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Create order
export async function POST(request: NextRequest) {
  try {
    const user = requireAuth(request)
    
    if (user.role !== 'buyer') {
      return NextResponse.json({ error: 'Only buyers can create orders' }, { status: 403 })
    }

    const {
      productId,
      sellerId,
      quantity,
      negotiatedPrice,
      deliveryAddress,
      phoneNumber,
    } = await request.json()

    if (!productId || !sellerId || !quantity || !negotiatedPrice || !deliveryAddress || !phoneNumber) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check stock availability (but don't reduce yet - will reduce when order is confirmed)
    const productResult = await query(
      'SELECT stock_quantity FROM products WHERE id = $1',
      [productId]
    )

    if (productResult.rows.length === 0) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    const availableStock = Number(productResult.rows[0].stock_quantity)
    if (availableStock < quantity) {
      return NextResponse.json({ 
        error: `Insufficient stock. Available: ${availableStock}, Requested: ${quantity}` 
      }, { status: 400 })
    }

    const totalPrice = negotiatedPrice * quantity

    const result = await query(
      `INSERT INTO orders (
        buyer_id, seller_id, product_id, quantity, 
        negotiated_price, total_price, delivery_address, phone_number, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
      RETURNING *`,
      [user.userId, sellerId, productId, quantity, negotiatedPrice, totalPrice, deliveryAddress, phoneNumber]
    )

    return NextResponse.json({ order: result.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('Create order error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
