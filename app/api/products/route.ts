import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { requireAuth } from '@/lib/auth-middleware'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const sellerId = searchParams.get('seller_id')
    const category = searchParams.get('category')

    let sql = `
      SELECT 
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
      WHERE 1=1
    `
    const params: any[] = []
    let paramCount = 1

    if (sellerId) {
      sql += ` AND sp.user_id = $${paramCount}`
      params.push(sellerId)
      paramCount++
    }

    if (category) {
      sql += ` AND p.category = $${paramCount}`
      params.push(category)
      paramCount++
    }

    sql += ' ORDER BY p.created_at DESC'

    const result = await query(sql, params)
    return NextResponse.json({ products: result.rows })
  } catch (error: any) {
    console.error('Get products error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Create product
export async function POST(request: NextRequest) {
  try {
    const user = requireAuth(request)
    
    if (user.role !== 'seller') {
      return NextResponse.json({ error: 'Only sellers can create products' }, { status: 403 })
    }

    const { name, description, price, stock_quantity, rating, image_url, category } = await request.json()

    if (!name || !price || stock_quantity === undefined) {
      return NextResponse.json({ error: 'Name, price, and stock quantity are required' }, { status: 400 })
    }

    // Get seller profile ID
    const sellerResult = await query(
      'SELECT id FROM seller_profiles WHERE user_id = $1',
      [user.userId]
    )

    if (sellerResult.rows.length === 0) {
      return NextResponse.json({ error: 'Seller profile not found' }, { status: 404 })
    }

    const sellerProfileId = sellerResult.rows[0].id

    const result = await query(
      `INSERT INTO products (
        seller_id, name, description, price, stock_quantity, 
        rating, image_url, category
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        sellerProfileId,
        name,
        description || null,
        price,
        stock_quantity,
        rating || 5,
        image_url || null,
        category || null,
      ]
    )

    return NextResponse.json({ product: result.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('Create product error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
