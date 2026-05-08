"use client"

import type React from "react"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { Plus, Trash2 } from "lucide-react"
import { PaginationControls, TABLE_PAGE_SIZE } from "@/components/pagination-controls"

interface PurchaseRecord {
  id: string
  supplier_name: string
  product_name: string
  quantity: number
  cost_price: number
  purchase_date: string
  notes: string
}

export default function InventoryPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([])
  const [inventoryPage, setInventoryPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    supplier_name: "",
    product_name: "",
    quantity: "",
    cost_price: "",
    notes: "",
  })

  useEffect(() => {
    const currentUser = getCurrentUser()
    if (!currentUser || currentUser.role !== "seller") {
      router.push("/")
      return
    }
    setUser(currentUser)

    // Load purchases from localStorage
    const stored = localStorage.getItem("seller-purchases")
    if (stored) {
      setPurchases(JSON.parse(stored))
    }
  }, [router])

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault()

    const newPurchase: PurchaseRecord = {
      id: Date.now().toString(),
      supplier_name: formData.supplier_name,
      product_name: formData.product_name,
      quantity: Number.parseInt(formData.quantity),
      cost_price: Number.parseFloat(formData.cost_price),
      purchase_date: new Date().toISOString(),
      notes: formData.notes,
    }

    const updated = [...purchases, newPurchase]
    setPurchases(updated)
    localStorage.setItem("seller-purchases", JSON.stringify(updated))

    setFormData({
      supplier_name: "",
      product_name: "",
      quantity: "",
      cost_price: "",
      notes: "",
    })
    setShowForm(false)
    alert("Purchase recorded successfully!")
  }

  const handleDelete = (id: string) => {
    const updated = purchases.filter((p) => p.id !== id)
    setPurchases(updated)
    localStorage.setItem("seller-purchases", JSON.stringify(updated))
  }

  const totalCost = purchases.reduce((sum, p) => sum + p.cost_price * p.quantity, 0)

  if (!user) return null

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold">Inventory Management</h1>
            <Button onClick={() => setShowForm(!showForm)} className="gap-2">
              <Plus className="w-4 h-4" />
              Record Purchase
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card className="p-6">
              <p className="text-sm text-muted-foreground">Total Purchases</p>
              <p className="text-3xl font-bold">{purchases.length}</p>
            </Card>
            <Card className="p-6">
              <p className="text-sm text-muted-foreground">Total Items</p>
              <p className="text-3xl font-bold">{purchases.reduce((sum, p) => sum + p.quantity, 0)}</p>
            </Card>
            <Card className="p-6">
              <p className="text-sm text-muted-foreground">Total Cost</p>
              <p className="text-3xl font-bold text-primary">${totalCost.toFixed(2)}</p>
            </Card>
          </div>

          {showForm && (
            <Card className="p-6 mb-8">
              <h2 className="font-bold text-lg mb-4">Record New Purchase</h2>
              <form onSubmit={handleAddPurchase} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Supplier Name</label>
                    <Input
                      value={formData.supplier_name}
                      onChange={(e) => setFormData({ ...formData, supplier_name: e.target.value })}
                      placeholder="e.g., XYZ Wholesale"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Product Name</label>
                    <Input
                      value={formData.product_name}
                      onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                      placeholder="e.g., iPhone 15 Pro"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Quantity</label>
                    <Input
                      type="number"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      placeholder="10"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Cost Price per Unit ($)</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.cost_price}
                      onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                      placeholder="800"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Additional notes..."
                    className="w-full px-3 py-2 border border-input rounded-lg"
                    rows={2}
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Record Purchase</Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <div className="space-y-4">
            <h2 className="font-bold text-lg">Purchase History</h2>
            {purchases.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">No purchase records yet</p>
                <Button onClick={() => setShowForm(true)} className="gap-2">
                  <Plus className="w-4 h-4" />
                  Record Your First Purchase
                </Button>
              </Card>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border">
                      <tr>
                        <th className="text-left py-3 px-4 font-medium">Supplier</th>
                        <th className="text-left py-3 px-4 font-medium">Product</th>
                        <th className="text-right py-3 px-4 font-medium">Quantity</th>
                        <th className="text-right py-3 px-4 font-medium">Cost/Unit</th>
                        <th className="text-right py-3 px-4 font-medium">Total Cost</th>
                        <th className="text-left py-3 px-4 font-medium">Date</th>
                        <th className="text-center py-3 px-4 font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchases
                        .slice((inventoryPage - 1) * TABLE_PAGE_SIZE, inventoryPage * TABLE_PAGE_SIZE)
                        .map((purchase) => (
                          <tr key={purchase.id} className="border-b border-border hover:bg-muted/50">
                            <td className="py-3 px-4">{purchase.supplier_name}</td>
                            <td className="py-3 px-4">{purchase.product_name}</td>
                            <td className="text-right py-3 px-4 font-medium">{purchase.quantity}</td>
                            <td className="text-right py-3 px-4">${purchase.cost_price.toFixed(2)}</td>
                            <td className="text-right py-3 px-4 font-bold text-primary">
                              ${(purchase.cost_price * purchase.quantity).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">
                              {new Date(purchase.purchase_date).toLocaleDateString()}
                            </td>
                            <td className="text-center py-3 px-4">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(purchase.id)}
                                className="text-destructive"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                {Math.ceil(purchases.length / TABLE_PAGE_SIZE) > 1 && (
                  <div className="mt-4 flex justify-center">
                    <PaginationControls
                      currentPage={inventoryPage}
                      totalPages={Math.ceil(purchases.length / TABLE_PAGE_SIZE) || 1}
                      onPageChange={setInventoryPage}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </>
  )
}
