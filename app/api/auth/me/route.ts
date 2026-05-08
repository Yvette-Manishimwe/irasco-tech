import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth-middleware'
import { query } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authUser = getAuthUser(request)
    
    if (!authUser) {
      return NextResponse.json({ user: null }, { status: 200 })
    }

    const result = await query(
      'SELECT id, email, full_name, role, phone, avatar_url FROM users WHERE id = $1',
      [authUser.userId]
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ user: null }, { status: 200 })
    }

    return NextResponse.json({ user: result.rows[0] })
  } catch (error: any) {
    console.error('Get user error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
