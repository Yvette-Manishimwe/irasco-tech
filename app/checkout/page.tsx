"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { ordersAPI } from "@/lib/api"
import Link from "next/link"
import { Upload, X } from "lucide-react"
import { PaginationControls, TABLE_PAGE_SIZE } from "@/components/pagination-controls"
import { uploadImageToCloudinary } from "@/lib/upload-utils"

export default function CheckoutPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [checkoutOrdersPage, setCheckoutOrdersPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState("")
  const [amountPaid, setAmountPaid] = useState("")
  const [deliveryCharges, setDeliveryCharges] = useState("")
  const [hasDelivery, setHasDelivery] = useState(false)
  const [proofFile, setProofFile] = useState<File | null>(null)
  // Optional proof of payment (image / pdf / text URL)
  const [proofPreview, setProofPreview] = useState<string | null>(null)

  useEffect(() => {
    const loadOrders = async () => {
      const currentUser = getCurrentUser()
      if (!currentUser) {
        router.push("/login?redirect=/checkout")
        return
      }
      setUser(currentUser)

      try {
        // Get only confirmed orders waiting for buyer payment
        const response = await ordersAPI.getAll("confirmed")
        const confirmedOrders = response.orders.filter((o: any) => o.status === "confirmed")
        setOrders(confirmedOrders)
        
        // Pre-fill amount paid with total
        const total = confirmedOrders.reduce((sum: number, order: any) => sum + Number(order.total_price || 0), 0)
        setAmountPaid(total.toFixed(2))
      } catch (error) {
        console.error('Error loading orders:', error)
        setOrders([])
      }
    }
    loadOrders()
  }, [router])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setProofFile(file)
      setLoading(true)
      
      // Show preview immediately
      const reader = new FileReader()
      reader.onloadend = () => {
        setProofPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
      
      // Upload to Cloudinary
      try {
        const result = await uploadImageToCloudinary(file, 'payment-proofs')
        setProofPreview(result.url)
      } catch (error) {
        console.error('Upload error:', error)
        alert('Failed to upload image. Please try again.')
        setProofFile(null)
        setProofPreview(null)
      } finally {
        setLoading(false)
      }
    }
  }

  const handleRemoveFile = () => {
    setProofFile(null)
    setProofPreview(null)
  }

  const handleCompleteCheckout = async () => {
    // Proof of payment is optional; only require method and amount
    if (!paymentMethod || !amountPaid) {
      alert("Please fill in payment method and amount paid")
      return
    }

    setLoading(true)

    try {
      // Store payment information (proof is optional)
      const paymentInfo = {
        payment_method: paymentMethod,
        amount_paid: Number(amountPaid),
        delivery_charges: hasDelivery ? Number(deliveryCharges || "0") : 0,
        proof_of_payment: proofPreview || null,
        payment_date: new Date().toISOString(),
      }

      // Update all orders with payment info and mark as shipped
      for (const order of orders) {
        await ordersAPI.update(order.id, { 
          status: "shipped",
          payment_info: paymentInfo,
          delivery_charges: hasDelivery ? Number(deliveryCharges || "0") : 0,
        })
      }

      if (orders.length > 0) {
        router.push(`/orders/${orders[0].id}/receipt`)
      } else {
        router.push("/orders")
      }
    } catch (error) {
      console.error('Error completing checkout:', error)
      alert('Failed to complete checkout. Please try again.')
      setLoading(false)
    }
  }

  if (!user) return null

  const totalAmount = orders.reduce((sum: number, order: any) => sum + Number(order.total_price || 0), 0)
  const deliveryTotal = hasDelivery ? Number(deliveryCharges || "0") : 0
  const grandTotal = totalAmount + deliveryTotal

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-4 py-8">
          {orders.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground mb-4">No orders ready for checkout</p>
              <Link href="/">
                <Button>Continue Shopping</Button>
              </Link>
            </Card>
          ) : (
            <>
              <h1 className="text-3xl font-bold mb-8">Payment Confirmation</h1>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Order Summary */}
                <Card className="p-6">
                  <h2 className="font-bold text-lg mb-4">Order Summary</h2>
                  <div className="space-y-4 mb-4">
                    {orders
                      .slice((checkoutOrdersPage - 1) * TABLE_PAGE_SIZE, checkoutOrdersPage * TABLE_PAGE_SIZE)
                      .map((order: any) => {
                      return (
                        <div key={order.id} className="border-b pb-4 last:border-b-0">
                          <p className="font-medium">{order.product_name || 'Product'}</p>
                          <p className="text-sm text-muted-foreground">Qty: {order.quantity}</p>
                          <p className="font-bold text-primary">${Number(order.total_price || 0).toFixed(2)}</p>
                        </div>
                      )
                    })}
                  </div>
                  {Math.ceil(orders.length / TABLE_PAGE_SIZE) > 1 && (
                    <div className="mb-4 flex justify-center">
                      <PaginationControls
                        currentPage={checkoutOrdersPage}
                        totalPages={Math.ceil(orders.length / TABLE_PAGE_SIZE) || 1}
                        onPageChange={setCheckoutOrdersPage}
                      />
                    </div>
                  )}

                  <div className="space-y-2 pt-4 border-t border-border">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-medium">${totalAmount.toFixed(2)}</span>
                    </div>
                    {hasDelivery && (
                      <div className="flex justify-between">
                        <span>Delivery Charges</span>
                        <span className="font-medium">${deliveryTotal.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-bold pt-2 border-t border-border">
                      <span>Total</span>
                      <span className="text-primary">${grandTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </Card>

                {/* Payment Form */}
                <Card className="p-6">
                  <h2 className="font-bold text-lg mb-4">Payment Details</h2>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="payment-method">Payment Method *</Label>
                      <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                        <SelectTrigger id="payment-method">
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mobile_money">Mobile Money</SelectItem>
                          <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="card">Credit/Debit Card</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="amount-paid">Amount Paid ($) *</Label>
                      <Input
                        id="amount-paid"
                        type="number"
                        step="0.01"
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(e.target.value)}
                        placeholder="0.00"
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          type="checkbox"
                          id="has-delivery"
                          checked={hasDelivery}
                          onChange={(e) => setHasDelivery(e.target.checked)}
                          className="w-4 h-4"
                        />
                        <Label htmlFor="has-delivery" className="cursor-pointer">
                          Has Delivery Charges
                        </Label>
                      </div>
                      {hasDelivery && (
                        <Input
                          type="number"
                          step="0.01"
                          value={deliveryCharges}
                          onChange={(e) => setDeliveryCharges(e.target.value)}
                          placeholder="Delivery charges"
                        />
                      )}
                    </div>

                    <div>
                      <Label htmlFor="proof">Proof of Payment (optional)</Label>
                      {!proofPreview ? (
                        <div className="mt-2">
                          <label
                            htmlFor="proof-upload"
                            className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-muted/50"
                          >
                            <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                            <p className="text-sm text-muted-foreground">Click to upload proof</p>
                            <input
                              id="proof-upload"
                              type="file"
                              // Allow images, PDF, and text files as proof
                              accept="image/*,.pdf,.txt,text/plain"
                              onChange={handleFileChange}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ) : (
                        <div className="mt-2 relative">
                          {proofPreview.startsWith("data:image") ? (
                            <img
                              src={proofPreview}
                              alt="Proof of payment"
                              className="w-full h-32 object-cover rounded-lg"
                            />
                          ) : (
                            <div className="w-full h-32 bg-muted rounded-lg flex items-center justify-center">
                              <p className="text-sm text-muted-foreground">PDF uploaded</p>
                            </div>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2"
                            onClick={handleRemoveFile}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>

                    <Button
                      onClick={handleCompleteCheckout}
                      disabled={loading || !paymentMethod || !amountPaid}
                      className="w-full"
                    >
                      {loading ? "Processing..." : "Confirm Payment & Generate Receipt"}
                    </Button>

                    <Link href="/orders">
                      <Button variant="outline" className="w-full">
                        Back to Orders
                      </Button>
                    </Link>
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  )
}
