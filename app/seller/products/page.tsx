"use client"

import type React from "react"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { uploadImageToCloudinary } from "@/lib/upload-utils"
import { productsAPI, apiRequest } from "@/lib/api"
import { Plus, Edit2, Trash2, Upload } from "lucide-react"
import { PaginationControls, PRODUCTS_PAGE_SIZE } from "@/components/pagination-controls"

export default function SellerProductsPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [products, setProducts] = useState<any[]>([])
  const [productsPage, setProductsPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [imagePreview, setImagePreview] = useState<string>("")
  const [uploading, setUploading] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    stock_quantity: "",
    rating: "5",
    image_url: "",
    category: "",
  })

  useEffect(() => {
    const loadProducts = async () => {
      const currentUser = getCurrentUser()
      if (!currentUser || currentUser.role !== "seller") {
        router.push("/")
        return
      }
      setUser(currentUser)
      
      try {
        // Load seller's products
        const response = await productsAPI.getAll({ seller_id: currentUser.id })
        setProducts(response.products)
      } catch (error) {
        console.error("Error loading products:", error)
        setProducts([])
      }
    }
    
    loadProducts()
  }, [router])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploading(true)
      
      // Show preview immediately
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
      
      // Upload to Cloudinary
      try {
        const result = await uploadImageToCloudinary(file, 'products')
        setFormData({ ...formData, image_url: result.url })
        setImagePreview(result.url)
      } catch (error) {
        console.error('Upload error:', error)
        alert('Failed to upload image. Please try again.')
        setImagePreview("")
      } finally {
        setUploading(false)
      }
    }
  }

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name || !formData.price || !formData.stock_quantity) {
      alert("Please fill in all required fields")
      return
    }

    if (!formData.image_url) {
      alert("Please upload a product image")
      return
    }

    try {
      const newProduct = await apiRequest<{ product: any }>("/products", {
        method: "POST",
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          price: Number.parseFloat(formData.price),
          stock_quantity: Number.parseInt(formData.stock_quantity),
          rating: Number.parseFloat(formData.rating),
          image_url: formData.image_url,
          category: formData.category,
        }),
      })

      // Reload products
      const response = await productsAPI.getAll({ seller_id: user.id })
      setProducts(response.products)

      setFormData({
        name: "",
        description: "",
        price: "",
        stock_quantity: "",
        rating: "5",
        image_url: "",
        category: "",
      })
      setImagePreview("")
      setShowForm(false)
      alert("Product created successfully!")
    } catch (error: any) {
      console.error("Error creating product:", error)
      alert(error.message || "Failed to create product")
    }
  }

  if (!user) return null

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold">Manage Products</h1>
            <Button onClick={() => setShowForm(!showForm)} className="gap-2">
              <Plus className="w-4 h-4" />
              Add New Product
            </Button>
          </div>

          {showForm && (
            <Card className="p-6 mb-8">
              <h2 className="font-bold text-lg mb-4">Create New Product</h2>
              <form onSubmit={handleAddProduct} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Product Name</label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., iPhone 15 Pro"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Category</label>
                    <Input
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      placeholder="e.g., Phones"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Price ($)</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="999"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Stock Quantity</label>
                    <Input
                      type="number"
                      value={formData.stock_quantity}
                      onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                      placeholder="10"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Rating</label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      max="5"
                      value={formData.rating}
                      onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                      placeholder="4.5"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Upload Product Image</label>
                    <div className="flex gap-2">
                      <Input type="file" accept="image/*" onChange={handleImageUpload} className="flex-1" />
                      <Upload className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                </div>

                {imagePreview && (
                  <div className="mt-4">
                    <label className="block text-sm font-medium mb-2">Image Preview</label>
                    <img
                      src={imagePreview || "/placeholder.svg"}
                      alt="Preview"
                      className="w-32 h-32 object-cover rounded"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Product description..."
                    className="w-full px-3 py-2 border border-input rounded-lg"
                    rows={3}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Create Product</Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <div className="space-y-4">
            <h2 className="font-bold text-lg">Your Products ({products.length})</h2>
            {products.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">No products yet</p>
                <Button onClick={() => setShowForm(true)} className="gap-2">
                  <Plus className="w-4 h-4" />
                  Create Your First Product
                </Button>
              </Card>
            ) : (
              <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {products
                  .slice((productsPage - 1) * PRODUCTS_PAGE_SIZE, productsPage * PRODUCTS_PAGE_SIZE)
                  .map((product) => (
                  <Card key={product.id} className="p-4 hover:shadow-lg transition">
                    <img
                      src={product.image_url || "/placeholder.svg?height=160&width=200&query=electronics"}
                      alt={product.name}
                      className="w-full h-40 object-cover rounded mb-3"
                    />
                    <h3 className="font-bold mb-1">{product.name}</h3>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{product.description}</p>
                    <div className="flex justify-between items-center mb-3">
                      <div>
                        <p className="text-sm text-muted-foreground">Price</p>
                        <p className="font-bold text-primary">${product.price}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Stock</p>
                        <p className="font-bold">{product.stock_quantity}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 gap-1 bg-transparent"
                        onClick={() => {
                          // TODO: Implement edit functionality
                          alert("Edit functionality coming soon")
                        }}
                      >
                        <Edit2 className="w-3 h-3" />
                        Edit
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive" 
                        className="flex-1 gap-1"
                        onClick={async () => {
                          if (confirm("Are you sure you want to delete this product?")) {
                            try {
                              await apiRequest(`/products/${product.id}`, {
                                method: "DELETE",
                              })
                              // Reload products
                              const response = await productsAPI.getAll({ seller_id: user.id })
                              setProducts(response.products)
                              alert("Product deleted successfully")
                            } catch (error: any) {
                              alert(error.message || "Failed to delete product")
                            }
                          }
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
              {Math.ceil(products.length / PRODUCTS_PAGE_SIZE) > 1 && (
                <div className="mt-8 flex justify-center">
                  <PaginationControls
                    currentPage={productsPage}
                    totalPages={Math.ceil(products.length / PRODUCTS_PAGE_SIZE) || 1}
                    onPageChange={setProductsPage}
                  />
                </div>
              )}
              </>
            )}
          </div>
        </div>
      </main>
    </>
  )
}
