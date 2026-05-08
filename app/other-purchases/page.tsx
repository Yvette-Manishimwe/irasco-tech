"use client"

import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { getCurrentUser } from "@/lib/auth-api"
import { Plus, Trash2, Building2 } from "lucide-react"
import { PaginationControls, TABLE_PAGE_SIZE } from "@/components/pagination-controls"

const OTHER_PURCHASES_STORAGE_KEY = "other-purchases"

interface OtherPurchase {
  id: string
  company_name: string
  product_name: string
  amount: number
  purchase_date: string
  notes: string
  created_at: string
}

export default function OtherPurchasesPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [purchases, setPurchases] = useState<OtherPurchase[]>([])
  const [purchasesPage, setPurchasesPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    company_name: "",
    product_name: "",
    amount: "",
    purchase_date: "",
    notes: "",
  })

  useEffect(() => {
    const currentUser = getCurrentUser()
    if (!currentUser) {
      router.push("/login")
      return
    }
    setUser(currentUser)
  }, [router])

  useEffect(() => {
    if (user) {
      loadPurchases()
    }
  }, [user])

  const loadPurchases = () => {
    if (typeof window === "undefined" || !user) return
    const data = localStorage.getItem(`${OTHER_PURCHASES_STORAGE_KEY}-${user.id}`)
    if (data) {
      setPurchases(JSON.parse(data))
    } else {
      setPurchases([])
    }
  }

  const savePurchases = (newPurchases: OtherPurchase[]) => {
    if (typeof window === "undefined" || !user) return
    localStorage.setItem(`${OTHER_PURCHASES_STORAGE_KEY}-${user.id}`, JSON.stringify(newPurchases))
    setPurchases(newPurchases)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    const newPurchase: OtherPurchase = {
      id: crypto.randomUUID?.() || Date.now().toString(),
      company_name: formData.company_name,
      product_name: formData.product_name,
      amount: parseFloat(formData.amount) || 0,
      purchase_date: formData.purchase_date || new Date().toISOString().split("T")[0],
      notes: formData.notes,
      created_at: new Date().toISOString(),
    }

    const updatedPurchases = [...purchases, newPurchase]
    savePurchases(updatedPurchases)
    setFormData({
      company_name: "",
      product_name: "",
      amount: "",
      purchase_date: "",
      notes: "",
    })
    setShowForm(false)
  }

  const handleDelete = (id: string) => {
    if (!user) return
    const updatedPurchases = purchases.filter((p) => p.id !== id)
    savePurchases(updatedPurchases)
  }

  if (!user) return null

  const totalAmount = purchases.reduce((sum, p) => sum + p.amount, 0)

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold">Other Purchases</h1>
            <Button onClick={() => setShowForm(!showForm)} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Purchase
            </Button>
          </div>

          {showForm && (
            <Card className="p-6 mb-6">
              <h2 className="font-bold text-lg mb-4">Record New Purchase</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="company_name">Company Name *</Label>
                    <Input
                      id="company_name"
                      value={formData.company_name}
                      onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                      placeholder="Enter company name"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="product_name">Product/Service Name *</Label>
                    <Input
                      id="product_name"
                      value={formData.product_name}
                      onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                      placeholder="Enter product or service name"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="amount">Amount ($) *</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="purchase_date">Purchase Date</Label>
                    <Input
                      id="purchase_date"
                      type="date"
                      value={formData.purchase_date}
                      onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Additional notes about this purchase..."
                    rows={3}
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Save Purchase</Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* Summary Card */}
          <Card className="p-6 mb-6">
            <div className="flex items-center gap-4">
              <Building2 className="w-8 h-8 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Purchases</p>
                <p className="text-2xl font-bold">{purchases.length}</p>
              </div>
              <div className="ml-auto">
                <p className="text-sm text-muted-foreground">Total Amount</p>
                <p className="text-2xl font-bold text-primary">${totalAmount.toFixed(2)}</p>
              </div>
            </div>
          </Card>

          {/* Purchases List */}
          {purchases.length === 0 ? (
            <Card className="p-8 text-center">
              <Building2 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No purchases recorded yet</p>
              <Button onClick={() => setShowForm(true)}>Add Your First Purchase</Button>
            </Card>
          ) : (
            <>
            <div className="space-y-4">
              {purchases
                .slice((purchasesPage - 1) * TABLE_PAGE_SIZE, purchasesPage * TABLE_PAGE_SIZE)
                .map((purchase) => (
                <Card key={purchase.id} className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Building2 className="w-5 h-5 text-primary" />
                        <h3 className="font-bold text-lg">{purchase.company_name}</h3>
                      </div>
                      <p className="text-muted-foreground mb-1">{purchase.product_name}</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Amount</p>
                          <p className="font-bold text-primary">${purchase.amount.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Purchase Date</p>
                          <p className="font-medium">
                            {new Date(purchase.purchase_date).toLocaleDateString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Recorded</p>
                          <p className="font-medium">
                            {new Date(purchase.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      {purchase.notes && (
                        <div className="mt-4 pt-4 border-t border-border">
                          <p className="text-sm text-muted-foreground mb-1">Notes</p>
                          <p className="text-sm">{purchase.notes}</p>
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(purchase.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
            {Math.ceil(purchases.length / TABLE_PAGE_SIZE) > 1 && (
              <div className="mt-6 flex justify-center">
                <PaginationControls
                  currentPage={purchasesPage}
                  totalPages={Math.ceil(purchases.length / TABLE_PAGE_SIZE) || 1}
                  onPageChange={setPurchasesPage}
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
