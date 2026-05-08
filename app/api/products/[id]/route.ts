import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { query } from '@/lib/db'

// Get single product
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const result = await query(
      `SELECT 
        p.id,
        p.name,
        p.description,
        p.price,
        p.stock_quantity,
        p.rating,
        p.image_url,
        p.category,
        p.created_at,
        p.seller_id,
        sp.store_name,
        sp.user_id as seller_user_id
      FROM products p
      JOIN seller_profiles sp ON p.seller_id = sp.id
      WHERE p.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    return NextResponse.json({ product: result.rows[0] })
  } catch (error: any) {
    console.error('Get product error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Update product
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(request)
    
    if (user.role !== 'seller') {
      return NextResponse.json({ error: 'Only sellers can update products' }, { status: 403 })
    }

    const updates = await request.json()
    const { id } = await params

    // Verify seller owns this product
    const productResult = await query(
      `SELECT p.seller_id, sp.user_id 
       FROM products p
       JOIN seller_profiles sp ON p.seller_id = sp.id
       WHERE p.id = $1`,
      [id]
    )

    if (productResult.rows.length === 0) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    if (productResult.rows[0].user_id !== user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Build update query
    const allowedFields = ['name', 'description', 'price', 'stock_quantity', 'rating', 'image_url', 'category']
    const updateFields: string[] = []
    const values: any[] = []
    let paramCount = 1

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        updateFields.push(`${key} = $${paramCount}`)
        values.push(value)
        paramCount++
      }
    }

    if (updateFields.length === 0) {
      return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`)
    values.push(id)

    const result = await query(
      `UPDATE products SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    )

    return NextResponse.json({ product: result.rows[0] })
  } catch (error: any) {
    console.error('Update product error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Delete product
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(request)
    
    if (user.role !== 'seller') {
      return NextResponse.json({ error: 'Only sellers can delete products' }, { status: 403 })
    }

    const { id } = await params

    // Verify seller owns this product
    const productResult = await query(
      `SELECT p.seller_id, sp.user_id 
       FROM products p
       JOIN seller_profiles sp ON p.seller_id = sp.id
       WHERE p.id = $1`,
      [id]
    )

    if (productResult.rows.length === 0) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    if (productResult.rows[0].user_id !== user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    await query('DELETE FROM products WHERE id = $1', [id])

    return NextResponse.json({ message: 'Product deleted successfully' })
  } catch (error: any) {
    console.error('Delete product error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
