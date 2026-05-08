"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { ordersAPI } from "@/lib/api"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { Package, ShoppingCart, AlertCircle, CheckCircle, MessageSquare, CreditCard, Download, FileText } from "lucide-react"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PaginationControls, TABLE_PAGE_SIZE } from "@/components/pagination-controls"

export default function SellerDashboard() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState<
    "overview" | "pending" | "orders" | "products" | "inventory" | "analytics" | "reports"
  >("overview")
  const [reportFilter, setReportFilter] = useState<"today" | "yesterday" | "7days" | "30days" | "custom">("today")
  const [customStartDate, setCustomStartDate] = useState("")
  const [customEndDate, setCustomEndDate] = useState("")
  const [pendingPage, setPendingPage] = useState(1)
  const [ordersTabPage, setOrdersTabPage] = useState(1)
  const [reportsTablePage, setReportsTablePage] = useState(1)

  useEffect(() => {
    const loadOrders = async () => {
      const currentUser = getCurrentUser()
      if (!currentUser || currentUser.role !== "seller") {
        router.push("/")
        return
      }
      setUser(currentUser)

      try {
        const response = await ordersAPI.getAll()
        console.log('Seller loaded orders:', response.orders.length)
        setOrders(response.orders)
      } catch (error) {
        console.error('Error loading seller orders:', error)
        setOrders([])
      }
    }
    loadOrders()
  }, [router])

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      await ordersAPI.update(orderId, { status: newStatus })
      const updated = orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      setOrders(updated)
    } catch (error) {
      console.error('Error updating order status:', error)
      alert('Failed to update order status. Please try again.')
    }
  }

  // Helper function to get filtered orders based on date range
  const getFilteredOrders = () => {
    const now = new Date()
    let startDate: Date
    let endDate: Date

    switch (reportFilter) {
      case "today":
        startDate = new Date(now)
        startDate.setHours(0, 0, 0, 0)
        endDate = new Date(now)
        endDate.setHours(23, 59, 59, 999)
        break
      case "yesterday":
        startDate = new Date(now)
        startDate.setDate(startDate.getDate() - 1)
        startDate.setHours(0, 0, 0, 0)
        endDate = new Date(startDate)
        endDate.setHours(23, 59, 59, 999)
        break
      case "7days":
        startDate = new Date(now)
        startDate.setDate(startDate.getDate() - 7)
        startDate.setHours(0, 0, 0, 0)
        endDate = new Date(now)
        endDate.setHours(23, 59, 59, 999)
        break
      case "30days":
        startDate = new Date(now)
        startDate.setDate(startDate.getDate() - 30)
        startDate.setHours(0, 0, 0, 0)
        endDate = new Date(now)
        endDate.setHours(23, 59, 59, 999)
        break
      case "custom":
        if (!customStartDate || !customEndDate) {
          return []
        }
        startDate = new Date(customStartDate)
        startDate.setHours(0, 0, 0, 0)
        endDate = new Date(customEndDate)
        endDate.setHours(23, 59, 59, 999)
        break
      default:
        return orders
    }

    return orders.filter((order) => {
      const orderDate = new Date(order.created_at)
      return orderDate >= startDate && orderDate <= endDate
    })
  }

  // Download report as CSV
  const downloadReport = (filteredOrders: any[]) => {
    if (filteredOrders.length === 0) {
      alert("No data to download")
      return
    }

    const getDateRangeLabel = () => {
      switch (reportFilter) {
        case "today":
          return "today"
        case "yesterday":
          return "yesterday"
        case "7days":
          return "last-7-days"
        case "30days":
          return "last-30-days"
        case "custom":
          return `${customStartDate}-to-${customEndDate}`
        default:
          return "all"
      }
    }

    const headers = [
      "Order ID",
      "Product Name",
      "Quantity",
      "Unit Price",
      "Total Price",
      "Status",
      "Buyer Name",
      "Delivery Address",
      "Phone Number",
      "Date Created",
    ]

    const rows = filteredOrders.map((order) => [
      order.id,
      order.product_name || "N/A",
      order.quantity,
      `$${Number(order.negotiated_price || 0).toFixed(2)}`,
      `$${Number(order.total_price || 0).toFixed(2)}`,
      order.status,
      order.buyer_name || "N/A",
      order.delivery_address || "N/A",
      order.phone_number || "N/A",
      new Date(order.created_at).toLocaleString(),
    ])

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)

    const dateRange = getDateRangeLabel()
    link.setAttribute("href", url)
    link.setAttribute("download", `seller-report-${dateRange}-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const stats = {
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.status === "pending").length,
    confirmedOrders: orders.filter((o) => o.status === "confirmed").length,
    shippedOrders: orders.filter((o) => o.status === "shipped").length,
    totalRevenue: orders.reduce((sum, o) => sum + Number(o.total_price || 0), 0),
  }

  const statusData = [
    { name: "Pending", value: stats.pendingOrders },
    { name: "Confirmed", value: stats.confirmedOrders },
    { name: "Shipped", value: stats.shippedOrders },
  ].filter(item => item.value > 0) // Only show statuses with orders

  const revenueData = [
    { name: "Week 1", revenue: 4000 },
    { name: "Week 2", revenue: 3000 },
    { name: "Week 3", revenue: 2000 },
    { name: "Week 4", revenue: 2780 },
  ]

  const COLORS = ["#fbbf24", "#60a5fa", "#34d399"]

  if (!user) return null

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold mb-8">Seller Dashboard</h1>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Orders</p>
                  <p className="text-2xl font-bold">{stats.totalOrders}</p>
                </div>
                <ShoppingCart className="w-8 h-8 text-primary opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Confirm</p>
                  <p className="text-2xl font-bold text-yellow-600">{stats.pendingOrders}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-yellow-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Confirmed</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.confirmedOrders}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-blue-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Shipped</p>
                  <p className="text-2xl font-bold text-green-600">{stats.shippedOrders}</p>
                </div>
                <Package className="w-8 h-8 text-green-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold text-primary">${stats.totalRevenue.toFixed(2)}</p>
              </div>
            </Card>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6 overflow-x-auto">
            {(["overview", "pending", "orders", "products", "inventory", "analytics", "reports"] as const).map((tab) => (
              <Link
                key={tab}
                href={tab === "products" ? "/seller/products" : tab === "inventory" ? "/seller/inventory" : "#"}
              >
                <Button
                  variant={activeTab === tab ? "default" : "outline"}
                  onClick={() => tab !== "products" && tab !== "inventory" && setActiveTab(tab)}
                >
                  {tab === "pending"
                    ? "Pending Confirmation"
                    : tab === "products"
                      ? "Create Product"
                      : tab === "inventory"
                        ? "Inventory"
                        : tab === "reports"
                          ? "Reports"
                          : tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Button>
              </Link>
            ))}
          </div>

          {activeTab === "pending" && (
            <Card className="p-6">
              <h2 className="font-bold text-lg mb-4">Orders Awaiting Your Confirmation</h2>
              {stats.pendingOrders === 0 ? (
                <p className="text-muted-foreground">No pending orders to confirm</p>
              ) : (
                <>
                <div className="space-y-4">
                  {orders
                    .filter((o) => o.status === "pending")
                    .slice((pendingPage - 1) * TABLE_PAGE_SIZE, pendingPage * TABLE_PAGE_SIZE)
                    .map((order) => (
                      <div key={order.id} className="border border-border rounded-lg p-4 bg-yellow-50">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                          <div>
                            <p className="text-sm text-muted-foreground">Order ID</p>
                            <p className="font-bold text-sm">{order.id}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Product</p>
                            <p className="font-bold">{order.product_name || 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Amount</p>
                            <p className="font-bold text-primary">${Number(order.total_price).toFixed(2)}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Quantity</p>
                            <p className="font-bold">{order.quantity}</p>
                          </div>
                        </div>

                      <div className="border-t border-border pt-4">
                        <div className="flex flex-wrap justify-between gap-2 mb-3">
                          <p className="text-xs text-muted-foreground">
                            Created:{" "}
                            <span className="font-medium text-foreground">
                              {new Date(order.created_at).toLocaleString()}
                            </span>
                          </p>
                        </div>
                        <p className="text-sm text-muted-foreground mb-1">Delivery Address</p>
                        <p className="text-sm mb-3">{order.delivery_address}</p>
                        <p className="text-sm text-muted-foreground mb-4">
                          Contact: {order.phone_number}
                        </p>
                        <div className="flex gap-2 flex-wrap">
                          <Link href={`/orders/${order.id}/chat`}>
                            <Button variant="outline" className="gap-2">
                              <MessageSquare className="w-4 h-4" />
                              Chat with Buyer
                            </Button>
                          </Link>
                          {order.status === "pending" && (
                            <Link href={`/seller/confirm/${order.id}`}>
                              <Button className="gap-2">
                                <CheckCircle className="w-4 h-4" />
                                Confirm & Proceed
                              </Button>
                            </Link>
                          )}
                          {order.status === "confirmed" && (
                            <Link href={`/seller/payment/${order.id}`}>
                              <Button className="gap-2">
                                <CreditCard className="w-4 h-4" />
                                Record Payment
                              </Button>
                            </Link>
                          )}
                        </div>
                      </div>
                      </div>
                    ))}
                </div>
                {Math.ceil(stats.pendingOrders / TABLE_PAGE_SIZE) > 1 && (
                  <div className="mt-4 flex justify-center">
                    <PaginationControls
                      currentPage={pendingPage}
                      totalPages={Math.ceil(stats.pendingOrders / TABLE_PAGE_SIZE) || 1}
                      onPageChange={setPendingPage}
                    />
                  </div>
                )}
                </>
              )}
            </Card>
          )}

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-6">
                <h2 className="font-bold text-lg mb-4">Order Status Distribution</h2>
                {statusData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    <p>No orders yet. Orders will appear here once you receive them.</p>
                  </div>
                )}
              </Card>

              <Card className="p-6">
                <h2 className="font-bold text-lg mb-4">Recent Activity</h2>
                {orders.length > 0 ? (
                  <div className="space-y-4">
                    {orders.slice(-5).map((order) => (
                      <div key={order.id} className="border-b border-border pb-4 last:border-b-0">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-sm">{order.product_name || 'N/A'}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(order.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <span className="text-sm font-bold text-primary">${Number(order.total_price).toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <p>No recent activity</p>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* Orders Tab */}
          {activeTab === "orders" && (
            <Card className="p-6">
              <h2 className="font-bold text-lg mb-4">All Orders</h2>
              <div className="space-y-4">
                {orders
                  .slice((ordersTabPage - 1) * TABLE_PAGE_SIZE, ordersTabPage * TABLE_PAGE_SIZE)
                  .map((order) => (
                  <div key={order.id} className="border border-border rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Order ID</p>
                        <p className="font-bold text-sm">{order.id}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Product</p>
                        <p className="font-bold">{order.product_name || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Price</p>
                        <p className="font-bold text-primary">${Number(order.total_price).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Status</p>
                        <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800 capitalize">
                          {order.status}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-border pt-4">
                      <p className="text-sm text-muted-foreground mb-2">Delivery Address</p>
                      <p className="text-sm mb-4">{order.delivery_address}</p>
                      <div className="flex gap-2 flex-wrap">
                        {order.status === "confirmed" && (
                          <>
                            <Link href={`/seller/payment/${order.id}`}>
                              <Button size="sm" className="gap-2">
                                <CreditCard className="w-4 h-4" />
                                Record Payment
                              </Button>
                            </Link>
                            <Button size="sm" variant="outline" onClick={() => updateOrderStatus(order.id, "shipped")}>
                              Mark as Shipped
                            </Button>
                          </>
                        )}
                        {order.status === "shipped" && (
                          <Button size="sm" variant="outline" onClick={() => updateOrderStatus(order.id, "delivered")}>
                            Mark as Delivered
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {Math.ceil(orders.length / TABLE_PAGE_SIZE) > 1 && (
                <div className="mt-4 flex justify-center">
                  <PaginationControls
                    currentPage={ordersTabPage}
                    totalPages={Math.ceil(orders.length / TABLE_PAGE_SIZE) || 1}
                    onPageChange={setOrdersTabPage}
                  />
                </div>
              )}
            </Card>
          )}

          {/* Analytics Tab */}
          {activeTab === "analytics" && (
            <Card className="p-6">
              <h2 className="font-bold text-lg mb-4">Revenue Analytics</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="revenue" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}

          {/* Reports Tab */}
          {activeTab === "reports" && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-bold text-lg">Sales Reports</h2>
                <Button
                  onClick={() => {
                    const filteredOrders = getFilteredOrders()
                    downloadReport(filteredOrders)
                  }}
                  className="gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download Report
                </Button>
              </div>

              {/* Date Filter */}
              <div className="mb-6 p-4 bg-muted/50 rounded-lg">
                <Label className="mb-3 block">Filter by Date Range</Label>
                <div className="flex flex-wrap gap-2 mb-4">
                  {(["today", "yesterday", "7days", "30days", "custom"] as const).map((filter) => (
                    <Button
                      key={filter}
                      variant={reportFilter === filter ? "default" : "outline"}
                      size="sm"
                      onClick={() => setReportFilter(filter)}
                    >
                      {filter === "7days" ? "Last 7 Days" : filter === "30days" ? "Last 30 Days" : filter.charAt(0).toUpperCase() + filter.slice(1)}
                    </Button>
                  ))}
                </div>

                {reportFilter === "custom" && (
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div>
                      <Label htmlFor="start-date">Start Date</Label>
                      <Input
                        id="start-date"
                        type="date"
                        value={customStartDate}
                        onChange={(e) => setCustomStartDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="end-date">End Date</Label>
                      <Input
                        id="end-date"
                        type="date"
                        value={customEndDate}
                        onChange={(e) => setCustomEndDate(e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Report Summary */}
              {(() => {
                const filteredOrders = getFilteredOrders()
                const reportStats = {
                  totalOrders: filteredOrders.length,
                  totalRevenue: filteredOrders.reduce((sum, o) => sum + Number(o.total_price || 0), 0),
                  pendingOrders: filteredOrders.filter((o) => o.status === "pending").length,
                  confirmedOrders: filteredOrders.filter((o) => o.status === "confirmed").length,
                  shippedOrders: filteredOrders.filter((o) => o.status === "shipped").length,
                  deliveredOrders: filteredOrders.filter((o) => o.status === "delivered").length,
                }

                return (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
                      <Card className="p-4">
                        <p className="text-xs text-muted-foreground mb-1">Total Orders</p>
                        <p className="text-2xl font-bold">{reportStats.totalOrders}</p>
                      </Card>
                      <Card className="p-4">
                        <p className="text-xs text-muted-foreground mb-1">Total Revenue</p>
                        <p className="text-2xl font-bold text-primary">${reportStats.totalRevenue.toFixed(2)}</p>
                      </Card>
                      <Card className="p-4">
                        <p className="text-xs text-muted-foreground mb-1">Pending</p>
                        <p className="text-2xl font-bold text-yellow-600">{reportStats.pendingOrders}</p>
                      </Card>
                      <Card className="p-4">
                        <p className="text-xs text-muted-foreground mb-1">Confirmed</p>
                        <p className="text-2xl font-bold text-blue-600">{reportStats.confirmedOrders}</p>
                      </Card>
                      <Card className="p-4">
                        <p className="text-xs text-muted-foreground mb-1">Shipped</p>
                        <p className="text-2xl font-bold text-green-600">{reportStats.shippedOrders}</p>
                      </Card>
                      <Card className="p-4">
                        <p className="text-xs text-muted-foreground mb-1">Delivered</p>
                        <p className="text-2xl font-bold text-purple-600">{reportStats.deliveredOrders}</p>
                      </Card>
                    </div>

                    {/* Orders Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="border-b border-border">
                          <tr>
                            <th className="text-left py-3 px-4 font-medium">Order ID</th>
                            <th className="text-left py-3 px-4 font-medium">Product</th>
                            <th className="text-right py-3 px-4 font-medium">Quantity</th>
                            <th className="text-right py-3 px-4 font-medium">Price</th>
                            <th className="text-left py-3 px-4 font-medium">Status</th>
                            <th className="text-left py-3 px-4 font-medium">Date</th>
                            <th className="text-left py-3 px-4 font-medium">Buyer</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredOrders.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="text-center py-8 text-muted-foreground">
                                No orders found for the selected date range
                              </td>
                            </tr>
                          ) : (
                            filteredOrders
                              .slice((reportsTablePage - 1) * TABLE_PAGE_SIZE, reportsTablePage * TABLE_PAGE_SIZE)
                              .map((order) => (
                              <tr key={order.id} className="border-b border-border hover:bg-muted/50">
                                <td className="py-3 px-4 font-mono text-xs">{order.id.slice(0, 8)}...</td>
                                <td className="py-3 px-4">{order.product_name || 'N/A'}</td>
                                <td className="text-right py-3 px-4">{order.quantity}</td>
                                <td className="text-right py-3 px-4 font-bold text-primary">
                                  ${Number(order.total_price || 0).toFixed(2)}
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                                      order.status === "delivered"
                                        ? "bg-green-100 text-green-800"
                                        : order.status === "shipped"
                                          ? "bg-blue-100 text-blue-800"
                                          : order.status === "confirmed"
                                            ? "bg-purple-100 text-purple-800"
                                            : "bg-yellow-100 text-yellow-800"
                                    } capitalize`}
                                  >
                                    {order.status}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-muted-foreground">
                                  {new Date(order.created_at).toLocaleDateString()}
                                </td>
                                <td className="py-3 px-4">{order.buyer_name || 'N/A'}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    {filteredOrders.length > TABLE_PAGE_SIZE && (
                      <div className="mt-4 flex justify-center">
                        <PaginationControls
                          currentPage={reportsTablePage}
                          totalPages={Math.ceil(filteredOrders.length / TABLE_PAGE_SIZE) || 1}
                          onPageChange={setReportsTablePage}
                        />
                      </div>
                    )}
                  </>
                )
              })()}
            </Card>
          )}
        </div>
      </main>
    </>
  )
}
