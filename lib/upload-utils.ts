// Client-side upload utilities

export async function uploadImageToCloudinary(
  file: File,
  folder: string = 'ecommerce'
): Promise<{ url: string; publicId: string }> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder)

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Upload failed')
  }

  return response.json()
}

export async function uploadMultipleImages(
  files: File[],
  folder: string = 'ecommerce'
): Promise<Array<{ url: string; publicId: string }>> {
  const formData = new FormData()
  files.forEach((file) => {
    formData.append('files', file)
  })
  formData.append('folder', folder)

  const response = await fetch('/api/upload', {
    method: 'PUT',
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Upload failed')
  }

  const data = await response.json()
  return data.images
}
