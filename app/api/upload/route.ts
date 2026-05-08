import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { uploadImageFromBuffer } from '@/lib/cloudinary'

export async function POST(request: NextRequest) {
  try {
    const user = requireAuth(request)
    
    // Only authenticated users can upload
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const folder = formData.get('folder') as string || 'ecommerce'

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Upload to Cloudinary
    const imageUrl = await uploadImageFromBuffer(buffer, folder)

    return NextResponse.json({ 
      url: imageUrl,
      publicId: imageUrl.split('/').slice(-2).join('/').split('.')[0] // Extract public ID
    })
  } catch (error: any) {
    console.error('Upload error:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}

// Handle multiple file uploads
export async function PUT(request: NextRequest) {
  try {
    const user = requireAuth(request)
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const folder = formData.get('folder') as string || 'ecommerce'

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    const uploadPromises = files.map(async (file) => {
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      const imageUrl = await uploadImageFromBuffer(buffer, folder)
      return {
        url: imageUrl,
        publicId: imageUrl.split('/').slice(-2).join('/').split('.')[0]
      }
    })

    const results = await Promise.all(uploadPromises)

    return NextResponse.json({ images: results })
  } catch (error: any) {
    console.error('Multiple upload error:', error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
