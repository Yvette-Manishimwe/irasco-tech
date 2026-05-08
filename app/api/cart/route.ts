import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth-middleware'
import { query } from '@/lib/db'
import { v4 as uuidv4 } from 'uuid'

// Get cart items
export async function GET(request: NextRequest) {
  try {
    const authUser = getAuthUser(request)
    
    // For guest users, return empty cart (they use session storage)
    if (!authUser) {
      return NextResponse.json({ items: [] })
    }

    const result = await query(
      `SELECT 
        ci.id,
        ci.product_id,
        ci.quantity,
        p.name,
        p.price,
        p.image_url,
        p.stock_quantity
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.buyer_id = $1
      ORDER BY ci.created_at DESC`,
      [authUser.userId]
    )

    return NextResponse.json({ items: result.rows })
  } catch (error: any) {
    console.error('Get cart error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Add to cart
export async function POST(request: NextRequest) {
  try {
    const authUser = getAuthUser(request)
    
    // Allow guest users to add to cart (they use session storage)
    // But we'll also save it if they're logged in
    const { productId, quantity = 1 } = await request.json()

    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 })
    }

    if (!authUser) {
      // For guest users, return success but they handle it in frontend
      return NextResponse.json({ 
        message: 'Added to cart (guest mode - saved in session)',
        guest: true 
      })
    }

    // Check if item already exists in cart
    const existing = await query(
      'SELECT id, quantity FROM cart_items WHERE buyer_id = $1 AND product_id = $2',
      [authUser.userId, productId]
    )

    if (existing.rows.length > 0) {
      // Update quantity
      await query(
        'UPDATE cart_items SET quantity = quantity + $1 WHERE id = $2',
        [quantity, existing.rows[0].id]
      )
    } else {
      // Insert new item
      await query(
        'INSERT INTO cart_items (buyer_id, product_id, quantity) VALUES ($1, $2, $3)',
        [authUser.userId, productId, quantity]
      )
    }

    return NextResponse.json({ message: 'Added to cart' })
  } catch (error: any) {
    console.error('Add to cart error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Remove from cart
export async function DELETE(request: NextRequest) {
  try {
    const authUser = getAuthUser(request)
    
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const itemId = searchParams.get('itemId')

    if (!itemId) {
      return NextResponse.json({ error: 'Item ID is required' }, { status: 400 })
    }

    await query(
      'DELETE FROM cart_items WHERE id = $1 AND buyer_id = $2',
      [itemId, authUser.userId]
    )

    return NextResponse.json({ message: 'Removed from cart' })
  } catch (error: any) {
    console.error('Remove from cart error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
