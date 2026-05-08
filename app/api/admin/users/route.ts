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
        u.id,
        u.email,
        u.full_name,
        u.role,
        u.phone,
        u.avatar_url,
        u.is_active,
        u.created_at,
        sp.id as seller_profile_id,
        sp.store_name,
        sp.status as seller_status
      FROM users u
      LEFT JOIN seller_profiles sp ON u.id = sp.user_id
      ORDER BY u.created_at DESC`
    )

    return NextResponse.json({ users: result.rows })
  } catch (error: any) {
    console.error('Get users error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
