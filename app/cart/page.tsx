"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { getCartItems, removeFromCart } from "@/lib/cart-utils"
import { productsAPI } from "@/lib/api"
import { PaginationControls, TABLE_PAGE_SIZE } from "@/components/pagination-controls"
import Link from "next/link"
import { Trash2, ShoppingCart } from "lucide-react"

export default function CartPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [cartItems, setCartItems] = useState<any[]>([])
  const [cartPage, setCartPage] = useState(1)

  useEffect(() => {
    const loadCart = async () => {
      const currentUser = getCurrentUser()
      // Allow guest users to view cart
      setUser(currentUser)
      
      try {
        const items = await getCartItems()
        // Fetch product details for each item
        const itemsWithProducts = await Promise.all(
          items.map(async (item) => {
            try {
              const productResponse = await productsAPI.getById(item.product_id)
              return { ...item, product: productResponse.product }
            } catch (error) {
              console.error(`Error loading product ${item.product_id}:`, error)
              return item
            }
          })
        )
        setCartItems(itemsWithProducts)
      } catch (error) {
        console.error('Error loading cart:', error)
        setCartItems([])
      }
    }
    loadCart()
  }, [])

  const handleRemove = async (itemId: string) => {
    try {
      await removeFromCart(itemId)
      setCartItems(cartItems.filter((i) => i.id !== itemId))
      // Dispatch custom event to update cart icon
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('cartUpdated'))
      }
    } catch (error) {
      console.error('Error removing item:', error)
    }
  }

  const total = cartItems.reduce((sum, item) => {
    const product = item.product
    const price = Number(product?.price) || 0
    return sum + price * item.quantity
  }, 0)

  // Allow guest users to view cart
  // if (!user) return null

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>

          {cartItems.length === 0 ? (
            <Card className="p-8 text-center">
              <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">Your cart is empty</p>
              <Link href="/">
                <Button>Continue Shopping</Button>
              </Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                {cartItems
                  .slice((cartPage - 1) * TABLE_PAGE_SIZE, cartPage * TABLE_PAGE_SIZE)
                  .map((item) => {
                  const product = item.product
                  if (!product) return null

                  // Ensure price is a number
                  const price = Number(product.price) || 0
                  const subtotal = price * item.quantity

                  return (
                    <Card key={item.id} className="p-4">
                      <div className="flex gap-4">
                        <img
                          src={product.image_url || "/placeholder.svg"}
                          alt={product.name}
                          className="w-24 h-24 object-cover rounded"
                        />
                        <div className="flex-1">
                          <h3 className="font-bold mb-1">{product.name}</h3>
                          <p className="text-sm text-muted-foreground mb-3">{product.description}</p>
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm text-muted-foreground">Price</p>
                              <p className="font-bold text-primary">${price.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Quantity</p>
                              <p className="font-bold">{item.quantity}</p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Subtotal</p>
                              <p className="font-bold">${subtotal.toFixed(2)}</p>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemove(item.id)}
                              className="text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
              {Math.ceil(cartItems.length / TABLE_PAGE_SIZE) > 1 && (
                <div className="lg:col-span-2 flex justify-center mt-4">
                  <PaginationControls
                    currentPage={cartPage}
                    totalPages={Math.ceil(cartItems.length / TABLE_PAGE_SIZE) || 1}
                    onPageChange={setCartPage}
                  />
                </div>
              )}

              <Card className="p-6 h-fit">
                <h2 className="font-bold text-lg mb-4">Order Summary</h2>
                <div className="space-y-3 mb-6 border-b border-border pb-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">${total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax (10%)</span>
                    <span className="font-medium">${(total * 0.1).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-primary">${(total * 1.1).toFixed(2)}</span>
                  </div>
                </div>
                {user ? (
                  <Link href="/checkout">
                    <Button className="w-full mb-2">Proceed to Checkout</Button>
                  </Link>
                ) : (
                  <Link href="/login?redirect=/checkout">
                    <Button className="w-full mb-2">Login to Checkout</Button>
                  </Link>
                )}
                <Link href="/">
                  <Button variant="outline" className="w-full bg-transparent">
                    Continue Shopping
                  </Button>
                </Link>
              </Card>
            </div>
          )}
        </div>
      </main>
    </>
  )
}
