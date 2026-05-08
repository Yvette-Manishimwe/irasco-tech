import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { query } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const admin = requireAuth(request)
    
    if (admin.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can create seller accounts' }, { status: 403 })
    }

    const { email, password, fullName, phone, storeName, description } = await request.json()

    if (!email || !password || !fullName || !storeName) {
      return NextResponse.json({ 
        error: 'Email, password, full name, and store name are required' 
      }, { status: 400 })
    }

    // Check if user already exists
    const existingUser = await query('SELECT id FROM users WHERE email = $1', [email])
    if (existingUser.rows.length > 0) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 400 })
    }

    const passwordHash = await bcrypt.hash(password, 10)

    // Create user with seller role
    const userResult = await query(
      `INSERT INTO users (email, password_hash, full_name, role, phone)
       VALUES ($1, $2, $3, 'seller', $4)
       RETURNING id, email, full_name, role, phone, avatar_url`,
      [email, passwordHash, fullName, phone || null]
    )

    const user = userResult.rows[0]

    // Create seller profile
    await query(
      `INSERT INTO seller_profiles (user_id, store_name, description, status)
       VALUES ($1, $2, $3, 'approved')`,
      [user.id, storeName, description || null]
    )

    return NextResponse.json({
      message: 'Seller account created successfully',
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
      },
    }, { status: 201 })
  } catch (error: any) {
    console.error('Create seller error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
