import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { query } from '@/lib/db'

// Get single order
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = requireAuth(request)
    const { id } = await Promise.resolve(params)
    
    console.log('Fetching order:', id, 'for user:', user.userId, 'role:', user.role)

    const result = await query(
      `SELECT 
        o.*,
        p.name as product_name,
        p.image_url as product_image,
        sp.store_name,
        u.full_name as buyer_name
      FROM orders o
      JOIN products p ON o.product_id = p.id
      JOIN seller_profiles sp ON o.seller_id = sp.id
      LEFT JOIN users u ON o.buyer_id = u.id
      WHERE o.id = $1`,
      [id]
    )

    console.log('Order query result:', result.rows.length, 'rows')

    if (result.rows.length === 0) {
      console.error('Order not found in database:', id)
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const order = result.rows[0]

    // Check if user has access to this order
    if (user.role === 'buyer' && order.buyer_id !== user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }
    if (user.role === 'seller') {
      const sellerCheck = await query(
        'SELECT user_id FROM seller_profiles WHERE id = $1',
        [order.seller_id]
      )
      if (sellerCheck.rows[0]?.user_id !== user.userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
      }
    }

    return NextResponse.json({ order })
  } catch (error: any) {
    console.error('Get order error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Update order
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = requireAuth(request)
    const updates = await request.json()
    const { id } = await Promise.resolve(params)

    // Get current order
    const orderResult = await query('SELECT * FROM orders WHERE id = $1', [id])
    if (orderResult.rows.length === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const order = orderResult.rows[0]

    // Check permissions
    if (user.role === 'buyer' && order.buyer_id !== user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }
    
    // Check seller permissions
    if (user.role === 'seller') {
      const sellerCheck = await query(
        'SELECT user_id FROM seller_profiles WHERE id = $1',
        [order.seller_id]
      )
      if (sellerCheck.rows[0]?.user_id !== user.userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
      }
    }

    // Build update query
    const allowedFields = ['status', 'negotiated_price', 'total_price', 'payment_info', 'delivery_charges', 'quantity', 'delivery_address', 'phone_number']
    const updateFields: string[] = []
    const values: any[] = []
    let paramCount = 1
    const needsTotalPriceRecalc = updates.quantity || updates.negotiated_price

    for (const [key, value] of Object.entries(updates)) {
      // Skip total_price if we're going to recalculate it
      if (key === 'total_price' && needsTotalPriceRecalc) {
        continue
      }
      if (allowedFields.includes(key)) {
        updateFields.push(`${key} = $${paramCount}`)
        values.push(value)
        paramCount++
      }
    }

    if (updateFields.length === 0 && !needsTotalPriceRecalc) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
    }

    // Recalculate total_price if quantity or negotiated_price changed
    if (needsTotalPriceRecalc) {
      const currentOrder = orderResult.rows[0]
      const finalQuantity = updates.quantity || currentOrder.quantity
      const finalPrice = updates.negotiated_price || currentOrder.negotiated_price
      updateFields.push(`total_price = $${paramCount}`)
      values.push(finalQuantity * finalPrice)
      paramCount++
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`)
    // Add the order ID for WHERE clause
    values.push(id)
    const whereParam = paramCount

    const result = await query(
      `UPDATE orders SET ${updateFields.join(', ')} WHERE id = $${whereParam} RETURNING *`,
      values
    )

    // Reduce stock quantity when order is confirmed (only reduce once)
    if (updates.status === 'confirmed') {
      const currentStatus = order.status
      // Only reduce stock if order wasn't already confirmed or shipped
      if (currentStatus !== 'confirmed' && currentStatus !== 'shipped' && currentStatus !== 'delivered') {
        // Get product to check stock
        const productResult = await query(
          'SELECT stock_quantity FROM products WHERE id = $1',
          [order.product_id]
        )
        
        if (productResult.rows.length > 0) {
          const currentStock = Number(productResult.rows[0].stock_quantity)
          const orderQuantity = Number(order.quantity)
          
          if (currentStock >= orderQuantity) {
            // Reduce stock
            await query(
              'UPDATE products SET stock_quantity = stock_quantity - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
              [orderQuantity, order.product_id]
            )
            console.log(`✅ Reduced stock for product ${order.product_id} by ${orderQuantity}. New stock: ${currentStock - orderQuantity}`)
          } else {
            console.warn(`⚠️ Insufficient stock for product ${order.product_id}. Current: ${currentStock}, Required: ${orderQuantity}`)
            // Return error - can't confirm order without stock
            return NextResponse.json({ 
              error: `Insufficient stock. Available: ${currentStock}, Required: ${orderQuantity}` 
            }, { status: 400 })
          }
        }
      }
    }

    // Restore stock if order is cancelled
    if (updates.status === 'cancelled') {
      const currentStatus = order.status
      // Only restore if order was previously confirmed/shipped (stock was already reduced)
      if (currentStatus === 'confirmed' || currentStatus === 'shipped') {
        const orderQuantity = Number(order.quantity)
        await query(
          'UPDATE products SET stock_quantity = stock_quantity + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [orderQuantity, order.product_id]
        )
        console.log(`✅ Restored stock for product ${order.product_id} by ${orderQuantity} (order cancelled)`)
      }
    }

    return NextResponse.json({ order: result.rows[0] })
  } catch (error: any) {
    console.error('Update order error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
