"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { ordersAPI } from "@/lib/api"
import Link from "next/link"
import { MessageSquare, CheckCircle, Clock, CreditCard } from "lucide-react"
import { PaginationControls, TABLE_PAGE_SIZE } from "@/components/pagination-controls"

export default function OrdersPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [ordersPage, setOrdersPage] = useState(1)

  useEffect(() => {
    const loadOrders = async () => {
      const currentUser = getCurrentUser()
      if (!currentUser) {
        router.push("/login")
        return
      }
      setUser(currentUser)

      try {
        const response = await ordersAPI.getAll()
        console.log('Loaded orders:', response.orders.length, 'for role:', currentUser.role)
        setOrders(response.orders)
      } catch (error) {
        console.error('Error loading orders:', error)
        setOrders([])
      }
    }
    loadOrders()
  }, [router])

  if (!user) return null

  const totalOrdersPages = Math.ceil(orders.length / TABLE_PAGE_SIZE) || 1
  const paginatedOrders = orders.slice(
    (ordersPage - 1) * TABLE_PAGE_SIZE,
    ordersPage * TABLE_PAGE_SIZE
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "confirmed":
        return "bg-blue-100 text-blue-800"
      case "shipped":
        return "bg-purple-100 text-purple-800"
      case "delivered":
        return "bg-green-100 text-green-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "confirmed":
      case "shipped":
      case "delivered":
        return <CheckCircle className="w-4 h-4" />
      case "pending":
        return <Clock className="w-4 h-4" />
      default:
        return null
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold mb-8">
            {user.role === "buyer" ? "My Orders" : "Pending Orders to Confirm"}
          </h1>

          {orders.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground mb-4">
                {user.role === "buyer" ? "You haven't placed any orders yet" : "You don't have any pending orders"}
              </p>
              {user.role === "buyer" && (
                <Link href="/">
                  <Button>Start Shopping</Button>
                </Link>
              )}
            </Card>
          ) : (
            <>
            <div className="space-y-4">
              {paginatedOrders.map((order) => {
                return (
                  <Card key={order.id} className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Order ID</p>
                        <p className="font-bold text-sm">{order.id}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{user.role === "buyer" ? "Seller" : "Buyer"}</p>
                        <p className="font-bold">
                          {user.role === "buyer" ? order.store_name : order.buyer_name || "Buyer #" + order.buyer_id?.substring(0, 8)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Status</p>
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(
                            order.status,
                          )}`}
                        >
                          {getStatusIcon(order.status)}
                          {order.status}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Amount</p>
                        <p className="font-bold text-primary text-lg">${Number(order.total_price).toFixed(2)}</p>
                      </div>
                    </div>

                    <div className="border-t border-border pt-4 mb-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Product</p>
                        <p className="font-bold">{order.product_name}</p>
                        <p className="text-sm">
                          Qty: {order.quantity} × ${Number(order.negotiated_price).toFixed(2)}
                        </p>
                      </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Delivery Details</p>
                          <p className="text-sm font-medium">{order.delivery_address}</p>
                          <p className="text-sm text-muted-foreground">{order.phone_number}</p>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border pt-4 flex flex-wrap gap-3">
                      {/* Chat button - available for both buyer and seller on pending/confirmed orders */}
                      {(order.status === "pending" || order.status === "confirmed") && (
                        <Link href={`/orders/${order.id}/chat`}>
                          <Button size="sm" variant={user.role === "seller" ? "outline" : "default"} className="gap-2">
                            <MessageSquare className="w-4 h-4" />
                            {user.role === "buyer" ? "Continue Negotiation" : "Chat with Buyer"}
                          </Button>
                        </Link>
                      )}
                      
                      {/* Seller actions for pending orders */}
                      {order.status === "pending" && user.role === "seller" && (
                        <Link href={`/seller/confirm/${order.id}`}>
                          <Button size="sm" className="gap-2">
                            <CheckCircle className="w-4 h-4" />
                            Confirm Order
                          </Button>
                        </Link>
                      )}
                      
                      {/* Seller actions for confirmed orders - Record Payment */}
                      {order.status === "confirmed" && user.role === "seller" && (
                        <Link href={`/seller/payment/${order.id}`}>
                          <Button size="sm" className="gap-2">
                            <CreditCard className="w-4 h-4" />
                            Record Payment
                          </Button>
                        </Link>
                      )}
                      
                      {/* Buyer actions for confirmed orders */}
                      {order.status === "confirmed" && user.role === "buyer" && (
                        <Link href="/checkout">
                          <Button size="sm">Proceed to Payment</Button>
                        </Link>
                      )}
                      
                      {/* Receipt for shipped orders */}
                      {order.status === "shipped" && (
                        <Link href={`/orders/${order.id}/receipt`}>
                          <Button size="sm" variant="outline">
                            View Receipt
                          </Button>
                        </Link>
                      )}
                    </div>
                  </Card>
                )
              })}
            </div>
            {totalOrdersPages > 1 && (
              <div className="mt-8 flex justify-center">
                <PaginationControls
                  currentPage={ordersPage}
                  totalPages={totalOrdersPages}
                  onPageChange={setOrdersPage}
                />
              </div>
            )}
            </>
          )}
        </div>
      </main>
    </>
  )
}
