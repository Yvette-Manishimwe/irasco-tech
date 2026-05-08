"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ShoppingCart, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getCartItems, removeFromCart, type CartItem } from "@/lib/cart-utils"
import { productsAPI } from "@/lib/api"
import { getCurrentUser } from "@/lib/auth-api"

export function CartIcon() {
  const [cartCount, setCartCount] = useState(0)
  const [cartItems, setCartItems] = useState<any[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const loadCart = async () => {
    try {
      const items = await getCartItems()
      setCartCount(items.reduce((sum, item) => sum + item.quantity, 0))
      
      // Load product details for dropdown
      if (isOpen) {
        setLoading(true)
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
        setCartItems(itemsWithProducts.filter(item => item.product))
        setLoading(false)
      }
    } catch (error) {
      console.error('Error loading cart:', error)
      setCartCount(0)
      setCartItems([])
    }
  }

  useEffect(() => {
    loadCart()

    // Listen for storage events (for guest cart updates)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'guest-cart') {
        loadCart()
      }
    }

    // Listen for custom cart update events
    const handleCartUpdate = () => {
      loadCart()
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('cartUpdated', handleCartUpdate)

    // Poll for updates (every 2 seconds) - for logged-in users
    const interval = setInterval(() => {
      loadCart()
    }, 2000)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('cartUpdated', handleCartUpdate)
      clearInterval(interval)
    }
  }, [isOpen])

  const handleRemove = async (itemId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    try {
      await removeFromCart(itemId)
      await loadCart()
      // Dispatch custom event to update other components
      window.dispatchEvent(new Event('cartUpdated'))
    } catch (error) {
      console.error('Error removing item:', error)
    }
  }

  const total = cartItems.reduce((sum, item) => {
    const product = item.product
    const price = Number(product?.price) || 0
    return sum + price * item.quantity
  }, 0)

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        className="relative"
        onClick={() => setIsOpen(!isOpen)}
      >
        <ShoppingCart className="w-5 h-5" />
        {cartCount > 0 && (
          <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {cartCount > 99 ? '99+' : cartCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-lg shadow-lg z-50 max-h-96 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h3 className="font-bold text-lg">Shopping Cart</h3>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setIsOpen(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="overflow-y-auto flex-1">
              {loading ? (
                <div className="p-4 text-center text-muted-foreground">Loading...</div>
              ) : cartItems.length === 0 ? (
                <div className="p-8 text-center">
                  <ShoppingCart className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Your cart is empty</p>
                </div>
              ) : (
                <div className="p-2">
                  {cartItems.map((item) => {
                    const product = item.product
                    if (!product) return null

                    const price = Number(product.price) || 0
                    const subtotal = price * item.quantity

                    return (
                      <div
                        key={item.id}
                        className="flex gap-3 p-2 hover:bg-muted rounded-lg transition-colors"
                      >
                        <img
                          src={product.image_url || "/placeholder.svg"}
                          alt={product.name}
                          className="w-16 h-16 object-cover rounded"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm truncate">{product.name}</h4>
                          <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                          <p className="text-sm font-bold text-primary">${subtotal.toFixed(2)}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={(e) => handleRemove(item.id, e)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="p-4 border-t border-border bg-muted/50">
                <div className="flex justify-between items-center mb-3">
                  <span className="font-bold">Total:</span>
                  <span className="font-bold text-primary">${total.toFixed(2)}</span>
                </div>
                <Link href="/cart" onClick={() => setIsOpen(false)}>
                  <Button className="w-full">View Cart</Button>
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
