"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useRouter, useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { ordersAPI } from "@/lib/api"
import Link from "next/link"
import { MessageSquare } from "lucide-react"

export default function SellerConfirmPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.orderId as string
  const [user, setUser] = useState<any>(null)
  const [order, setOrder] = useState<any>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const loadOrder = async () => {
      const currentUser = getCurrentUser()
      if (!currentUser || currentUser.role !== "seller") {
        router.push("/")
        return
      }
      setUser(currentUser)

      try {
        const orderResponse = await ordersAPI.getById(orderId)
        const foundOrder = orderResponse.order
        if (foundOrder) {
          setOrder(foundOrder)
        } else {
          router.push("/seller/dashboard")
        }
      } catch (error) {
        console.error('Error loading order:', error)
        router.push("/seller/dashboard")
      }
    }
    loadOrder()
  }, [orderId, router])

  const handleConfirmOrder = async () => {
    setLoading(true)
    try {
      await ordersAPI.update(orderId, { status: "confirmed" })
      // Redirect to payment method selection page
      router.push(`/seller/payment/${orderId}`)
    } catch (error) {
      console.error('Error confirming order:', error)
      alert('Failed to confirm order. Please try again.')
      setLoading(false)
    }
  }

  if (!user || !order) return null

  if (confirmed) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-background">
          <div className="max-w-2xl mx-auto px-4 py-8">
            <Card className="p-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold mb-2">Order Confirmed!</h1>
              <p className="text-muted-foreground mb-8">
                You have confirmed this order. The buyer will proceed to payment.
              </p>

              <Button onClick={() => router.push("/seller/dashboard")} className="w-full">
                Back to Dashboard
              </Button>
            </Card>
          </div>
        </main>
      </>
    )
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold mb-8">Confirm Order</h1>

          <Card className="p-6 mb-6">
            <h2 className="font-bold text-lg mb-4">Order Details</h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Order ID</p>
                <p className="font-bold">{order.id}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Product</p>
                <p className="font-bold">{order.product_name || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Quantity</p>
                <p className="font-bold">{order.quantity}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Negotiated Price</p>
                <p className="font-bold text-primary">${Number(order.negotiated_price).toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Amount</p>
                <p className="font-bold text-lg text-primary">${Number(order.total_price).toFixed(2)}</p>
              </div>
              <div className="border-t pt-4">
                <p className="text-sm text-muted-foreground">Delivery Address</p>
                <p className="font-medium">{order.delivery_address}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Contact Phone</p>
                <p className="font-medium">{order.phone_number}</p>
              </div>
            </div>
          </Card>

          <div className="space-y-3">
            <Link href={`/orders/${orderId}/chat`}>
              <Button variant="outline" className="w-full gap-2">
                <MessageSquare className="w-4 h-4" />
                Chat with Buyer
              </Button>
            </Link>
            <Button onClick={handleConfirmOrder} disabled={loading} className="w-full">
              {loading ? "Confirming..." : "Confirm & Proceed to Checkout"}
            </Button>
            <Button variant="outline" onClick={() => router.push("/seller/dashboard")} className="w-full">
              Back to Dashboard
            </Button>
          </div>
        </div>
      </main>
    </>
  )
}
