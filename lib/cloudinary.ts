import { v2 as cloudinary } from 'cloudinary'

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export { cloudinary }

export async function uploadImage(file: File | Blob, folder: string = 'ecommerce'): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onloadend = async () => {
      try {
        const base64 = reader.result as string
        const result = await cloudinary.uploader.upload(base64, {
          folder,
          resource_type: 'auto',
          transformation: [
            { quality: 'auto' },
            { fetch_format: 'auto' }
          ]
        })
        resolve(result.secure_url)
      } catch (error) {
        reject(error)
      }
    }
    
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export async function uploadImageFromBuffer(buffer: Buffer, folder: string = 'ecommerce'): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'auto',
        transformation: [
          { quality: 'auto' },
          { fetch_format: 'auto' }
        ]
      },
      (error, result) => {
        if (error) {
          reject(error)
        } else {
          resolve(result!.secure_url)
        }
      }
    )
    
    uploadStream.end(buffer)
  })
}

export function getCloudinaryUrl(publicId: string, options?: any): string {
  return cloudinary.url(publicId, options)
}

export async function deleteImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId)
}
