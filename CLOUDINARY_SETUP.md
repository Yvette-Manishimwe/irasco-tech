# Cloudinary Setup Guide

## Step 1: Create Cloudinary Account

1. Go to https://cloudinary.com
2. Sign up for a free account
3. After signup, you'll see your dashboard with credentials

## Step 2: Get Your Credentials

From Cloudinary Dashboard, copy:
- **Cloud Name** (e.g., `dxyz123abc`)
- **API Key** (e.g., `123456789012345`)
- **API Secret** (e.g., `abcdefghijklmnopqrstuvwxyz123456`)

## Step 3: Update .env.local

Add these to your `.env.local` file:

```env
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

**Example:**
```env
CLOUDINARY_CLOUD_NAME=dxyz123abc
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=abcdefghijklmnopqrstuvwxyz123456
```

## Step 4: Restart Server

After adding credentials, restart your development server:

```bash
npm run dev:all
```

## How It Works

### Image Upload Flow

1. **User selects image** → Frontend
2. **Image uploaded to Cloudinary** → `/api/upload` endpoint
3. **Cloudinary returns URL** → Stored in database
4. **Image displayed** → Using Cloudinary URL

### Upload Locations

- **Product Images**: `ecommerce/products/`
- **Payment Proofs**: `ecommerce/payment-proofs/`
- **User Avatars**: `ecommerce/avatars/` (if implemented)

### Features

✅ Automatic image optimization
✅ Automatic format conversion (WebP when supported)
✅ Responsive image delivery
✅ CDN delivery (fast loading)
✅ Secure URLs

## API Endpoints

### Single Image Upload
```typescript
POST /api/upload
FormData:
  - file: File
  - folder: string (optional, default: 'ecommerce')

Response:
{
  url: "https://res.cloudinary.com/...",
  publicId: "ecommerce/filename"
}
```

### Multiple Image Upload
```typescript
PUT /api/upload
FormData:
  - files: File[] (multiple)
  - folder: string (optional)

Response:
{
  images: [
    { url: "...", publicId: "..." },
    { url: "...", publicId: "..." }
  ]
}
```

## Usage in Components

### Using ImageUpload Component

```tsx
import { ImageUpload } from "@/components/ImageUpload"

<ImageUpload
  value={product.image_url}
  onChange={(url) => setProduct({ ...product, image_url: url })}
  folder="products"
  label="Product Image"
  required
/>
```

### Manual Upload

```tsx
import { uploadImageToCloudinary } from "@/lib/upload-utils"

const handleUpload = async (file: File) => {
  const result = await uploadImageToCloudinary(file, 'products')
  console.log(result.url) // Cloudinary URL
}
```

## Troubleshooting

**Error: "Cloudinary config missing"**
- Check `.env.local` has all three Cloudinary variables
- Restart server after adding credentials

**Error: "Upload failed"**
- Verify API key and secret are correct
- Check Cloudinary account is active
- Check file size (free tier has limits)

**Images not displaying**
- Check URL is valid Cloudinary URL
- Verify image was uploaded successfully
- Check browser console for errors

## Free Tier Limits

- **Storage**: 25 GB
- **Bandwidth**: 25 GB/month
- **Transformations**: Unlimited
- **Upload size**: 10 MB per image

For production, consider upgrading to a paid plan.
