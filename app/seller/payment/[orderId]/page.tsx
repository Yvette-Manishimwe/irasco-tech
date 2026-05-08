"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useRouter, useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { ordersAPI } from "@/lib/api"
import { CreditCard, Smartphone, DollarSign, Receipt } from "lucide-react"

export default function SellerPaymentPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.orderId as string
  const [user, setUser] = useState<any>(null)
  const [order, setOrder] = useState<any>(null)
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "momo" | "card" | "">("")
  const [paymentAmount, setPaymentAmount] = useState("")
  const [deliveryCharges, setDeliveryCharges] = useState("")
  const [loading, setLoading] = useState(false)
  const [receiptGenerated, setReceiptGenerated] = useState(false)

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
          setPaymentAmount(Number(foundOrder.total_price).toFixed(2))
          setDeliveryCharges(foundOrder.delivery_charges ? Number(foundOrder.delivery_charges).toFixed(2) : "0.00")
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

  const handleSubmitPayment = async () => {
    if (!paymentMethod || !paymentAmount) {
      alert('Please select payment method and enter payment amount')
      return
    }

    setLoading(true)
    try {
      const paymentInfo = {
        method: paymentMethod,
        amount: Number(paymentAmount),
        delivery_charges: Number(deliveryCharges) || 0,
        timestamp: new Date().toISOString(),
      }

      await ordersAPI.update(orderId, {
        payment_info: paymentInfo,
        delivery_charges: Number(deliveryCharges) || 0,
        status: "shipped", // Mark as shipped after payment
      })

      setReceiptGenerated(true)
    } catch (error) {
      console.error('Error submitting payment:', error)
      alert('Failed to submit payment. Please try again.')
      setLoading(false)
    }
  }

  const handleViewReceipt = () => {
    router.push(`/orders/${orderId}/receipt`)
  }

  if (!user || !order) return null

  if (receiptGenerated) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-background">
          <div className="max-w-2xl mx-auto px-4 py-8">
            <Card className="p-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Receipt className="w-8 h-8 text-green-600" />
              </div>
              <h1 className="text-3xl font-bold mb-2">Payment Recorded!</h1>
              <p className="text-muted-foreground mb-8">
                Payment information has been saved. You can now view the receipt.
              </p>

              <div className="space-y-3">
                <Button onClick={handleViewReceipt} className="w-full">
                  View Receipt
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => router.push("/seller/dashboard")} 
                  className="w-full"
                >
                  Back to Dashboard
                </Button>
              </div>
            </Card>
          </div>
        </main>
      </>
    )
  }

  const totalWithDelivery = Number(paymentAmount) + Number(deliveryCharges || 0)

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold mb-8">Record Payment</h1>

          <Card className="p-6 mb-6">
            <h2 className="font-bold text-lg mb-4">Order Details</h2>
            <div className="space-y-3">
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
                <p className="text-sm text-muted-foreground">Subtotal</p>
                <p className="font-bold">${Number(order.total_price).toFixed(2)}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6 mb-6">
            <h2 className="font-bold text-lg mb-4">Payment Method</h2>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <button
                type="button"
                onClick={() => setPaymentMethod("cash")}
                className={`p-4 border-2 rounded-lg transition-all ${
                  paymentMethod === "cash"
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <DollarSign className="w-8 h-8 mx-auto mb-2" />
                <p className="font-medium">Cash</p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("momo")}
                className={`p-4 border-2 rounded-lg transition-all ${
                  paymentMethod === "momo"
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <Smartphone className="w-8 h-8 mx-auto mb-2" />
                <p className="font-medium">MoMo</p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("card")}
                className={`p-4 border-2 rounded-lg transition-all ${
                  paymentMethod === "card"
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <CreditCard className="w-8 h-8 mx-auto mb-2" />
                <p className="font-medium">Card</p>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="paymentAmount">Payment Amount ($) *</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  step="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <Label htmlFor="deliveryCharges">Delivery Charges ($)</Label>
                <Input
                  id="deliveryCharges"
                  type="number"
                  step="0.01"
                  value={deliveryCharges}
                  onChange={(e) => setDeliveryCharges(e.target.value)}
                  placeholder="0.00"
                />
              </div>

              {paymentAmount && (
                <div className="pt-4 border-t">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm text-muted-foreground">Subtotal</p>
                    <p className="font-medium">${Number(paymentAmount).toFixed(2)}</p>
                  </div>
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm text-muted-foreground">Delivery Charges</p>
                    <p className="font-medium">${Number(deliveryCharges || 0).toFixed(2)}</p>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t">
                    <p className="font-bold text-lg">Total</p>
                    <p className="font-bold text-lg text-primary">${totalWithDelivery.toFixed(2)}</p>
                  </div>
                </div>
              )}
            </div>
          </Card>

          <div className="space-y-3">
            <Button 
              onClick={handleSubmitPayment} 
              disabled={loading || !paymentMethod || !paymentAmount}
              className="w-full"
            >
              {loading ? "Recording Payment..." : "Record Payment & Generate Receipt"}
            </Button>
            <Button 
              variant="outline" 
              onClick={() => router.push("/seller/dashboard")} 
              className="w-full"
            >
              Cancel
            </Button>
          </div>
        </div>
      </main>
    </>
  )
}
