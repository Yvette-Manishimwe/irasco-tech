import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { query } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const admin = requireAuth(request)
    
    if (admin.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can access this' }, { status: 403 })
    }

    const result = await query(
      `SELECT 
        sp.id,
        sp.store_name,
        sp.description,
        sp.rating,
        sp.total_sales,
        sp.status,
        sp.created_at,
        u.id as user_id,
        u.email,
        u.full_name,
        u.phone
      FROM seller_profiles sp
      JOIN users u ON sp.user_id = u.id
      ORDER BY sp.created_at DESC`
    )

    return NextResponse.json({ sellers: result.rows })
  } catch (error: any) {
    console.error('Get sellers error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
