"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useRouter, useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { ordersAPI } from "@/lib/api"
import { Download, Home } from "lucide-react"

export default function ReceiptPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.id as string
  const [user, setUser] = useState<any>(null)
  const [order, setOrder] = useState<any>(null)
  const [receipt, setReceipt] = useState<any>(null)

  useEffect(() => {
    const loadOrder = async () => {
      const currentUser = getCurrentUser()
      if (!currentUser) {
        router.push("/login")
        return
      }
      setUser(currentUser)

      try {
        const orderResponse = await ordersAPI.getById(orderId)
        const foundOrder = orderResponse.order
        if (foundOrder) {
          setOrder(foundOrder)

          // Generate receipt
          const receiptNum = `REC-${Date.now()}`
          const deliveryCharges = foundOrder.delivery_charges || foundOrder.payment_info?.delivery_charges || 0
          const subtotal = Number(foundOrder.total_price) || 0
          const tax = subtotal * 0.1
          const total = subtotal + tax + Number(deliveryCharges)
          const generatedReceipt = {
            id: crypto.randomUUID?.() || Date.now().toString(),
            receipt_number: receiptNum,
            order_id: orderId,
            subtotal: subtotal,
            tax: tax,
            delivery_charges: Number(deliveryCharges) || 0, // Ensure it's a number
            total: total,
            created_at: new Date().toISOString(),
          }
          setReceipt(generatedReceipt)
        } else {
          router.push("/orders")
        }
      } catch (error) {
        console.error('Error loading order:', error)
        router.push("/orders")
      }
    }
    loadOrder()
  }, [orderId, router])

  const handleDownloadReceipt = () => {
    const element = document.getElementById("receipt-content")
    if (!element) return

    const content = element.innerText
    const blob = new Blob([content], { type: "text/plain" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `receipt-${receipt?.receipt_number}.txt`
    a.click()
  }

  if (!user || !order || !receipt) return null

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <Card className="p-8" id="receipt-content">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold">RECEIPT</h1>
              <p className="text-muted-foreground">Receipt #: {receipt.receipt_number}</p>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>
                <p className="text-sm text-muted-foreground">From</p>
                <p className="font-bold">{order.store_name || 'Seller'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Bill To</p>
                <p className="font-bold">{order.buyer_name || user.full_name}</p>
                <p className="text-sm text-muted-foreground">{order.delivery_address}</p>
              </div>
            </div>

            <table className="w-full mb-8">
              <thead className="border-b border-t border-border">
                <tr>
                  <th className="text-left py-2 font-medium">Item</th>
                  <th className="text-right py-2 font-medium">Qty</th>
                  <th className="text-right py-2 font-medium">Unit Price</th>
                  <th className="text-right py-2 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="py-4">{order.product_name || 'Product'}</td>
                  <td className="text-right">{order.quantity}</td>
                  <td className="text-right">${Number(order.negotiated_price).toFixed(2)}</td>
                  <td className="text-right font-bold">${Number(order.total_price).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>

            <div className="flex justify-end mb-8">
              <div className="w-64 space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium">${receipt.subtotal.toFixed(2)}</span>
                </div>
                {Number(receipt.delivery_charges || 0) > 0 && (
                  <div className="flex justify-between">
                    <span>Delivery Charges</span>
                    <span className="font-medium">${Number(receipt.delivery_charges || 0).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Tax (10%)</span>
                  <span className="font-medium">${receipt.tax.toFixed(2)}</span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary">${receipt.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {order.payment_info && (
              <div className="border-t border-border pt-6 mb-6">
                <h3 className="font-bold mb-3">Payment Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Payment Method</p>
                    <p className="font-medium capitalize">
                      {typeof order.payment_info === 'object' && order.payment_info.method 
                        ? order.payment_info.method 
                        : order.payment_info?.payment_method?.replace("_", " ") || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Amount Paid</p>
                    <p className="font-medium">
                      ${typeof order.payment_info === 'object' && order.payment_info.amount
                        ? Number(order.payment_info.amount).toFixed(2)
                        : Number(order.payment_info?.amount_paid || 0).toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Payment Date</p>
                    <p className="font-medium">
                      {typeof order.payment_info === 'object' && order.payment_info.timestamp
                        ? new Date(order.payment_info.timestamp).toLocaleDateString()
                        : order.payment_info?.payment_date 
                          ? new Date(order.payment_info.payment_date).toLocaleDateString()
                          : new Date().toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {order.payment_info && typeof order.payment_info === 'object' && order.payment_info.proof_of_payment && (
                  <div className="mt-4">
                    <p className="text-sm text-muted-foreground mb-2">Proof of Payment</p>
                    {order.payment_info.proof_of_payment.startsWith("data:image") ? (
                      <img
                        src={order.payment_info.proof_of_payment}
                        alt="Proof of payment"
                        className="w-full max-w-md h-48 object-cover rounded-lg border border-border"
                      />
                    ) : (
                      <div className="w-full max-w-md h-48 bg-muted rounded-lg flex items-center justify-center border border-border">
                        <p className="text-sm text-muted-foreground">Proof of payment uploaded</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
              <p>Thank you for your purchase!</p>
              <p>Order Date: {new Date(order.created_at).toLocaleDateString()}</p>
              <p>Delivery Address: {order.delivery_address}</p>
              <p>Contact: {order.phone_number}</p>
            </div>
          </Card>

          <div className="flex gap-4 mt-6 justify-center">
            <Button onClick={handleDownloadReceipt} className="gap-2">
              <Download className="w-4 h-4" />
              Download Receipt
            </Button>
            <Button variant="outline" onClick={() => router.push("/orders")}>
              <Home className="w-4 h-4 mr-2" />
              Back to Orders
            </Button>
          </div>
        </div>
      </main>
    </>
  )
}
