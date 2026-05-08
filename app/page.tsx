"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { Star, ShoppingCart } from "lucide-react"
import { productsAPI } from "@/lib/api"
import { PaginationControls, PRODUCTS_PAGE_SIZE } from "@/components/pagination-controls"
import { getCurrentUser } from "@/lib/auth-api"
import { addToCart } from "@/lib/cart-utils"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

export default function Home() {
  const router = useRouter()
  const [products, setProducts] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)
  const [productsPage, setProductsPage] = useState(1)

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const response = await productsAPI.getAll()
        setProducts(response.products)
      } catch (error) {
        console.error('Error loading products:', error)
      }
    }
    loadProducts()
    setUser(getCurrentUser())
  }, [])

  const handlePurchase = (productId: string) => {
    const currentUser = getCurrentUser()
    if (!currentUser) {
      router.push("/login?redirect=/purchase/" + productId)
      return
    }

    if (currentUser.role !== "buyer") {
      alert("Only buyers can purchase")
      return
    }

    router.push(`/purchase/${productId}`)
  }

  const handleAddToCart = async (productId: string) => {
    // Guest users can add to cart (stored in sessionStorage)
    try {
      await addToCart(productId, 1)
      // Dispatch custom event to update cart icon
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('cartUpdated'))
      }
    } catch (error) {
      console.error('Error adding to cart:', error)
    }
  }

  const showFeaturedProducts = true
  const totalProductPages = Math.ceil(products.length / PRODUCTS_PAGE_SIZE) || 1
  const paginatedProducts = products.slice(
    (productsPage - 1) * PRODUCTS_PAGE_SIZE,
    productsPage * PRODUCTS_PAGE_SIZE
  )

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        {/* Hero Section */}
        <section className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground py-16 px-4">
          <div className="max-w-7xl mx-auto text-center">
            <h1 className="text-4xl font-bold mb-4">Welcome to ElectroHub</h1>
            <p className="text-xl mb-8 opacity-90">Browse and purchase premium electronics from verified sellers</p>
            {!user && (
              <div className="flex gap-4 justify-center">
                <Link href="/login">
                  <Button variant="secondary" size="lg">
                    Login to Shop
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="outline" size="lg" className="bg-white/10 hover:bg-white/20 text-white border-white/30 border-2">
                    Create Account
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Featured Products - Visible to Everyone */}
        {showFeaturedProducts && (
          <section className="max-w-7xl mx-auto px-4 py-16">
            <h2 className="text-3xl font-bold mb-12">Featured Products</h2>
            {products.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">No products available yet</p>
              </Card>
            ) : (
              <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProducts.map((product) => (
                  <Card key={product.id} className="overflow-hidden hover:shadow-lg transition flex flex-col">
                    <img
                      src={product.image_url || "/placeholder.svg?height=200&width=300&query=electronics"}
                      alt={product.name}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-4 flex flex-col flex-1">
                      <h3 className="font-bold text-lg mb-2">{product.name}</h3>
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{product.description}</p>

                      <div className="flex items-center justify-between mb-4">
                        <span className="text-2xl font-bold text-primary">${product.price}</span>
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm font-medium">{product.rating}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm text-muted-foreground">
                          {product.stock_quantity > 0 ? (
                            <span className="text-green-600">In Stock ({product.stock_quantity})</span>
                          ) : (
                            <span className="text-destructive">Out of Stock</span>
                          )}
                        </span>
                      </div>

                      <div className="flex gap-2 mt-auto">
                        <Button
                          onClick={() => handlePurchase(product.id)}
                          disabled={product.stock_quantity === 0}
                          className="flex-1"
                        >
                          Purchase Now
                        </Button>
                        <Button
                          onClick={() => handleAddToCart(product.id)}
                          disabled={product.stock_quantity === 0}
                          variant="outline"
                          className="flex-1"
                        >
                          <ShoppingCart className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
              {totalProductPages > 1 && (
                <div className="mt-8 flex justify-center">
                  <PaginationControls
                    currentPage={productsPage}
                    totalPages={totalProductPages}
                    onPageChange={setProductsPage}
                  />
                </div>
              )}
              </>
            )}
          </section>
        )}

        {/* Seller/Admin Dashboard Redirect */}
        {user?.role === "seller" && (
          <section className="max-w-7xl mx-auto px-4 py-16 text-center">
            <Card className="p-12">
              <h2 className="text-2xl font-bold mb-4">Welcome, Seller!</h2>
              <p className="text-muted-foreground mb-8">Go to your dashboard to manage products and orders</p>
              <Link href="/seller/dashboard">
                <Button size="lg">Go to Dashboard</Button>
              </Link>
            </Card>
          </section>
        )}

        {user?.role === "admin" && (
          <section className="max-w-7xl mx-auto px-4 py-16 text-center">
            <Card className="p-12">
              <h2 className="text-2xl font-bold mb-4">Welcome, Admin!</h2>
              <p className="text-muted-foreground mb-8">Go to admin panel to monitor platform activity</p>
              <Link href="/admin/dashboard">
                <Button size="lg">Go to Admin Dashboard</Button>
              </Link>
            </Card>
          </section>
        )}
      </main>
    </>
  )
}
