"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { apiRequest } from "@/lib/api"
import { ordersAPI, productsAPI } from "@/lib/api"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useState as useProductsState } from "react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts"
import { Users, TrendingUp, ShoppingCart, CheckCircle } from "lucide-react"
import { PaginationControls, TABLE_PAGE_SIZE, CHAT_HISTORY_PAGE_SIZE } from "@/components/pagination-controls"

export default function AdminDashboard() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [allUsers, setAllUsers] = useState<any[]>([])
  const [allOrders, setAllOrders] = useState<any[]>([])
  const [sellers, setSellers] = useState<any[]>([])
  const [chatHistory, setChatHistory] = useState<any[]>([])
  const [loadingChatHistory, setLoadingChatHistory] = useState(false)
  const [activeTab, setActiveTab] = useState<"overview" | "sellers" | "create-seller" | "orders" | "users" | "chat-history">("overview")
  const [showCreateSeller, setShowCreateSeller] = useState(false)
  const [sellerForm, setSellerForm] = useState({
    email: "",
    password: "",
    fullName: "",
    phone: "",
    storeName: "",
    description: "",
  })
  const [creating, setCreating] = useState(false)
  const [adminOrdersPage, setAdminOrdersPage] = useState(1)
  const [adminUsersPage, setAdminUsersPage] = useState(1)
  const [adminSellersPage, setAdminSellersPage] = useState(1)
  const [adminChatPage, setAdminChatPage] = useState(1)
  const [chatDateFilter, setChatDateFilter] = useState<"all" | "today" | "yesterday" | "7days" | "30days" | "custom">("all")
  const [chatStartDate, setChatStartDate] = useState("")
  const [chatEndDate, setChatEndDate] = useState("")

  useEffect(() => {
    const loadData = async () => {
      const currentUser = getCurrentUser()
      if (!currentUser || currentUser.role !== "admin") {
        router.push("/")
        return
      }
      setUser(currentUser)

      try {
        // Load users
        const usersResponse = await apiRequest<{ users: any[] }>("/admin/users")
        setAllUsers(usersResponse.users)

        // Load sellers
        const sellersResponse = await apiRequest<{ sellers: any[] }>("/admin/sellers")
        setSellers(sellersResponse.sellers)

        // Load orders (admin can see all orders)
        try {
          const ordersResponse = await ordersAPI.getAll()
          setAllOrders(ordersResponse.orders)
        } catch (error) {
          // If admin orders endpoint doesn't work, try regular endpoint
          console.log("Using regular orders endpoint")
          setAllOrders([])
        }
      } catch (error) {
        console.error("Error loading admin data:", error)
      }
    }

    loadData()
  }, [router])

  // Load chat history when chat-history tab is active
  useEffect(() => {
    const loadChatHistory = async () => {
      if (activeTab !== "chat-history" || !user || user.role !== "admin") return
      
      setLoadingChatHistory(true)
      try {
        const response = await apiRequest<{ conversations: any[], total_messages: number }>("/admin/chat-history")
        setChatHistory(response.conversations || [])
      } catch (error) {
        console.error("Error loading chat history:", error)
        setChatHistory([])
      } finally {
        setLoadingChatHistory(false)
      }
    }

    loadChatHistory()
  }, [activeTab, user])

  // Reset chat page when date filter changes
  useEffect(() => {
    setAdminChatPage(1)
  }, [chatDateFilter, chatStartDate, chatEndDate])

  const stats = {
    totalUsers: allUsers.length,
    totalBuyers: allUsers.filter((u) => u.role === "buyer").length,
    totalSellers: allUsers.filter((u) => u.role === "seller").length,
    totalOrders: allOrders.length,
    totalRevenue: allOrders.reduce((sum, o) => sum + Number(o.total_price || 0), 0),
    pendingOrders: allOrders.filter((o) => o.status === "pending").length,
    completedOrders: allOrders.filter((o) => o.status === "delivered").length,
  }

  // Calculate seller performance with order data
  const sellerPerformance = sellers.map((seller: any) => {
    // Match orders by seller profile id
    const sellerOrders = allOrders.filter((o: any) => o.seller_id === seller.id)
    const totalRevenue = sellerOrders.reduce((sum: number, o: any) => sum + Number(o.total_price || 0), 0)
    return {
      id: seller.id,
      store_name: seller.store_name,
      status: seller.status || 'approved',
      order_count: sellerOrders.length,
      total_revenue: totalRevenue,
      rating: seller.rating || 0,
    }
  })

  const orderStatusData = [
    { name: "Pending", value: stats.pendingOrders },
    { name: "Confirmed", value: allOrders.filter((o) => o.status === "confirmed").length },
    { name: "Shipped", value: allOrders.filter((o) => o.status === "shipped").length },
    { name: "Delivered", value: stats.completedOrders },
  ]

  const revenueData = [
    { date: "Mon", revenue: 2400 },
    { date: "Tue", revenue: 1398 },
    { date: "Wed", revenue: 9800 },
    { date: "Thu", revenue: 3908 },
    { date: "Fri", revenue: 4800 },
    { date: "Sat", revenue: 3800 },
    { date: "Sun", revenue: 4300 },
  ]

  if (!user) return null

  // Helper: filter chat conversations by date
  const getFilteredConversations = () => {
    if (!chatHistory || chatHistory.length === 0) return []

    if (chatDateFilter === "all") {
      return chatHistory
    }

    const now = new Date()
    let startDate: Date
    let endDate: Date

    switch (chatDateFilter) {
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
        if (!chatStartDate || !chatEndDate) {
          return []
        }
        startDate = new Date(chatStartDate)
        startDate.setHours(0, 0, 0, 0)
        endDate = new Date(chatEndDate)
        endDate.setHours(23, 59, 59, 999)
        break
      default:
        return chatHistory
    }

    return chatHistory.filter((conversation: any) => {
      const created = new Date(conversation.order_created_at)
      return created >= startDate && created <= endDate
    })
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Users</p>
                  <p className="text-2xl font-bold">{stats.totalUsers}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.totalBuyers} buyers, {stats.totalSellers} sellers
                  </p>
                </div>
                <Users className="w-8 h-8 text-blue-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Orders</p>
                  <p className="text-2xl font-bold">{stats.totalOrders}</p>
                </div>
                <ShoppingCart className="w-8 h-8 text-purple-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold text-primary">${stats.totalRevenue.toFixed(2)}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completion Rate</p>
                  <p className="text-2xl font-bold">
                    {stats.totalOrders > 0 ? ((stats.completedOrders / stats.totalOrders) * 100).toFixed(1) : 0}%
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-500 opacity-20" />
              </div>
            </Card>
          </div>

          {/* Tabs */}
          <div className="flex gap-4 mb-6 overflow-x-auto">
            {(["overview", "sellers", "create-seller", "orders", "users", "chat-history"] as const).map((tab) => (
              <Button key={tab} variant={activeTab === tab ? "default" : "outline"} onClick={() => setActiveTab(tab)}>
                {tab === "chat-history" ? "Chat History" : tab === "create-seller" ? "Create Seller" : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Button>
            ))}
          </div>

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-6">
                <h2 className="font-bold text-lg mb-4">Order Status Distribution</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={orderStatusData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-6">
                <h2 className="font-bold text-lg mb-4">Weekly Revenue</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </div>
          )}

          {/* Create Seller Tab */}
          {activeTab === "create-seller" && (
            <Card className="p-6">
              <h2 className="font-bold text-lg mb-4">Create Seller Account</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  setCreating(true)
                  try {
                    await apiRequest("/admin/create-seller", {
                      method: "POST",
                      body: JSON.stringify(sellerForm),
                    })
                    alert("Seller account created successfully!")
                    setSellerForm({
                      email: "",
                      password: "",
                      fullName: "",
                      phone: "",
                      storeName: "",
                      description: "",
                    })
                    setActiveTab("sellers")
                    // Reload data
                    const usersResponse = await apiRequest<{ users: any[] }>("/admin/users")
                    setAllUsers(usersResponse.users)
                    const sellersResponse = await apiRequest<{ sellers: any[] }>("/admin/sellers")
                    setSellers(sellersResponse.sellers)
                  } catch (error: any) {
                    alert(error.message || "Failed to create seller account")
                  } finally {
                    setCreating(false)
                  }
                }}
                className="space-y-4 max-w-2xl"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="seller-email">Email *</Label>
                    <Input
                      id="seller-email"
                      type="email"
                      value={sellerForm.email}
                      onChange={(e) => setSellerForm({ ...sellerForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="seller-password">Password *</Label>
                    <Input
                      id="seller-password"
                      type="password"
                      value={sellerForm.password}
                      onChange={(e) => setSellerForm({ ...sellerForm, password: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="seller-name">Full Name *</Label>
                    <Input
                      id="seller-name"
                      type="text"
                      value={sellerForm.fullName}
                      onChange={(e) => setSellerForm({ ...sellerForm, fullName: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="seller-phone">Phone</Label>
                    <Input
                      id="seller-phone"
                      type="tel"
                      value={sellerForm.phone}
                      onChange={(e) => setSellerForm({ ...sellerForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label htmlFor="seller-store">Store Name *</Label>
                    <Input
                      id="seller-store"
                      type="text"
                      value={sellerForm.storeName}
                      onChange={(e) => setSellerForm({ ...sellerForm, storeName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label htmlFor="seller-desc">Description</Label>
                    <Textarea
                      id="seller-desc"
                      value={sellerForm.description}
                      onChange={(e) => setSellerForm({ ...sellerForm, description: e.target.value })}
                      rows={3}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={creating}>
                  {creating ? "Creating..." : "Create Seller Account"}
                </Button>
              </form>
            </Card>
          )}

          {/* Sellers Tab */}
          {activeTab === "sellers" && (
            <Card className="p-6">
              <h2 className="font-bold text-lg mb-4">Seller Performance</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-border">
                    <tr>
                      <th className="text-left py-3 font-medium">Store Name</th>
                      <th className="text-left py-3 font-medium">Status</th>
                      <th className="text-right py-3 font-medium">Orders</th>
                      <th className="text-right py-3 font-medium">Revenue</th>
                      <th className="text-right py-3 font-medium">Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sellerPerformance
                      .slice((adminSellersPage - 1) * TABLE_PAGE_SIZE, adminSellersPage * TABLE_PAGE_SIZE)
                      .map((seller) => (
                      <tr key={seller.id} className="border-b border-border hover:bg-muted/50">
                        <td className="py-3">{seller.store_name}</td>
                        <td className="py-3">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              seller.status === "approved"
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {seller.status}
                          </span>
                        </td>
                        <td className="text-right py-3 font-medium">{seller.order_count}</td>
                        <td className="text-right py-3 font-medium text-primary">${seller.total_revenue.toFixed(2)}</td>
                        <td className="text-right py-3">⭐ {seller.rating}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {Math.ceil(sellerPerformance.length / TABLE_PAGE_SIZE) > 1 && (
                <div className="mt-4 flex justify-center">
                  <PaginationControls
                    currentPage={adminSellersPage}
                    totalPages={Math.ceil(sellerPerformance.length / TABLE_PAGE_SIZE) || 1}
                    onPageChange={setAdminSellersPage}
                  />
                </div>
              )}
            </Card>
          )}

          {/* Orders Tab */}
          {activeTab === "orders" && (
            <Card className="p-6">
              <h2 className="font-bold text-lg mb-4">All Orders</h2>
              <div className="space-y-4">
                {allOrders
                  .slice((adminOrdersPage - 1) * TABLE_PAGE_SIZE, adminOrdersPage * TABLE_PAGE_SIZE)
                  .map((order) => (
                  <div key={order.id} className="border border-border rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Order ID</p>
                        <p className="font-bold text-sm">{order.id.slice(0, 8)}...</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Product</p>
                        <p className="font-bold">{order.product_name || `Product ${order.product_id.slice(0, 8)}`}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Price</p>
                        <p className="font-bold text-primary">${Number(order.total_price || 0).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Date</p>
                        <p className="font-bold text-sm">{new Date(order.created_at).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Status</p>
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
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
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {Math.ceil(allOrders.length / TABLE_PAGE_SIZE) > 1 && (
                <div className="mt-4 flex justify-center">
                  <PaginationControls
                    currentPage={adminOrdersPage}
                    totalPages={Math.ceil(allOrders.length / TABLE_PAGE_SIZE) || 1}
                    onPageChange={setAdminOrdersPage}
                  />
                </div>
              )}
            </Card>
          )}

          {/* Users Tab */}
          {activeTab === "users" && (
            <Card className="p-6">
              <h2 className="font-bold text-lg mb-4">All Users</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-border">
                    <tr>
                      <th className="text-left py-3 font-medium">Name</th>
                      <th className="text-left py-3 font-medium">Email</th>
                      <th className="text-left py-3 font-medium">Role</th>
                      <th className="text-left py-3 font-medium">Phone</th>
                      <th className="text-left py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers
                      .slice((adminUsersPage - 1) * TABLE_PAGE_SIZE, adminUsersPage * TABLE_PAGE_SIZE)
                      .map((u) => (
                      <tr key={u.id} className="border-b border-border hover:bg-muted/50">
                        <td className="py-3">{u.full_name}</td>
                        <td className="py-3 text-muted-foreground">{u.email}</td>
                        <td className="py-3">
                          <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 text-muted-foreground">{u.phone || "-"}</td>
                        <td className="py-3">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              u.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                            }`}
                          >
                            {u.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {Math.ceil(allUsers.length / TABLE_PAGE_SIZE) > 1 && (
                <div className="mt-4 flex justify-center">
                  <PaginationControls
                    currentPage={adminUsersPage}
                    totalPages={Math.ceil(allUsers.length / TABLE_PAGE_SIZE) || 1}
                    onPageChange={setAdminUsersPage}
                  />
                </div>
              )}
            </Card>
          )}

          {/* Chat History Tab */}
          {activeTab === "chat-history" && (
            <Card className="p-6">
              <h2 className="font-bold text-lg mb-2">Buyer-Seller Chat History</h2>
              <p className="text-sm text-muted-foreground mb-6">
                All conversations between buyers and sellers for price negotiation
              </p>

              {/* Date Filter for Chats */}
              <div className="mb-6 p-4 bg-muted/40 rounded-lg">
                <p className="text-xs font-semibold text-muted-foreground mb-2">Filter by date range</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {(["all", "today", "yesterday", "7days", "30days", "custom"] as const).map((filter) => (
                    <Button
                      key={filter}
                      size="sm"
                      variant={chatDateFilter === filter ? "default" : "outline"}
                      onClick={() => setChatDateFilter(filter)}
                    >
                      {filter === "7days"
                        ? "Last 7 Days"
                        : filter === "30days"
                          ? "Last 30 Days"
                          : filter === "all"
                            ? "All"
                            : filter.charAt(0).toUpperCase() + filter.slice(1)}
                    </Button>
                  ))}
                </div>
                {chatDateFilter === "custom" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                    <div>
                      <Label htmlFor="chat-start">Start Date</Label>
                      <Input
                        id="chat-start"
                        type="date"
                        value={chatStartDate}
                        onChange={(e) => setChatStartDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="chat-end">End Date</Label>
                      <Input
                        id="chat-end"
                        type="date"
                        value={chatEndDate}
                        max={new Date().toISOString().split("T")[0]}
                        onChange={(e) => setChatEndDate(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
              
              {loadingChatHistory ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Loading chat history...</p>
                </div>
              ) : (
                (() => {
                  const filteredConversations = getFilteredConversations()

                  if (filteredConversations.length === 0) {
                    return (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">
                          No chat conversations found for the selected date range
                        </p>
                      </div>
                    )
                  }

                  const totalPages = filteredConversations.length || 1
                  const pageConversations = filteredConversations.slice(
                    adminChatPage - 1,
                    adminChatPage,
                  )

                  return (
                    <>
                      <div className="space-y-6">
                        {pageConversations.map((conversation: any) => (
                          <Card key={conversation.order_id} className="p-6 bg-muted/30">
                      {/* Order Header */}
                      <div className="flex gap-4 mb-4 pb-4 border-b border-border">
                        <img
                          src={conversation.product_image || "/placeholder.svg"}
                          alt={conversation.product_name}
                          className="w-16 h-16 object-cover rounded"
                        />
                        <div className="flex-1">
                          <h3 className="font-bold text-lg">{conversation.product_name}</h3>
                          <div className="grid grid-cols-2 gap-4 mt-2 text-sm">
                            <div>
                              <p className="text-muted-foreground">Buyer:</p>
                              <p className="font-medium">{conversation.buyer_name}</p>
                              <p className="text-xs text-muted-foreground">{conversation.buyer_email}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Seller:</p>
                              <p className="font-medium">{conversation.seller_name} ({conversation.store_name})</p>
                              <p className="text-xs text-muted-foreground">{conversation.seller_email}</p>
                            </div>
                          </div>
                          <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                            <span>Order: {conversation.order_id.slice(0, 8)}...</span>
                            <span>•</span>
                            <span>Status: <span className="capitalize">{conversation.order_status}</span></span>
                            <span>•</span>
                            <span>{conversation.message_count} messages</span>
                            <span>•</span>
                            <span>{new Date(conversation.order_created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                          {/* Messages */}
                          <div className="space-y-3 max-h-96 overflow-y-auto">
                            {conversation.messages.map((msg: any) => (
                              <div
                                key={msg.id}
                                className={`p-3 rounded-lg ${
                                  msg.sender_role === 'buyer'
                                    ? 'bg-blue-50 border border-blue-200 ml-4'
                                    : 'bg-green-50 border border-green-200 mr-4'
                                }`}
                              >
                                <div className="flex items-start justify-between mb-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-sm">
                                      {msg.sender_name}
                                    </span>
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">
                                      {msg.sender_role}
                                    </span>
                                    <span className="text-xs text-muted-foreground">→</span>
                                    <span className="text-xs text-muted-foreground">{msg.receiver_name}</span>
                                  </div>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(msg.created_at).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-sm text-foreground">{msg.message}</p>
                              </div>
                            ))}
                          </div>
                        </Card>
                        ))}
                      </div>

                      {/* One conversation per page */}
                      {totalPages > 1 && (
                        <div className="mt-6 flex justify-center">
                          <PaginationControls
                            currentPage={adminChatPage}
                            totalPages={totalPages}
                            onPageChange={setAdminChatPage}
                          />
                        </div>
                      )}
                    </>
                  )
                })()
              )}
            </Card>
          )}
        </div>
      </main>
    </>
  )
}
