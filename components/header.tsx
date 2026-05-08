"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"
import { getCurrentUser, logout } from "@/lib/auth-api"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { CartIcon } from "@/components/cart-icon"

export function Header() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const currentUser = getCurrentUser()
    setUser(currentUser)
  }, [])

  const handleLogout = () => {
    logout()
    setUser(null)
    router.push("/")
  }

  return (
    <header className="bg-card border-b border-border sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold">
            E
          </div>
          <span className="font-bold text-lg">ElectroHub</span>
        </Link>

        <div className="flex items-center gap-4">
          {/* Cart Icon - Always visible for all users */}
          <CartIcon />

          {user ? (
            <>
              <span className="text-sm text-muted-foreground">{user.full_name}</span>

              {user.role === "buyer" && (
                <>
                  <Link href="/orders">
                    <Button variant="outline" size="sm">
                      My Orders
                    </Button>
                  </Link>
                  <Link href="/other-purchases">
                    <Button variant="outline" size="sm">
                      Other Purchases
                    </Button>
                  </Link>
                </>
              )}

              {user.role === "seller" && (
                <Link href="/seller/dashboard">
                  <Button variant="outline" size="sm">
                    Dashboard
                  </Button>
                </Link>
              )}

              {user.role === "admin" && (
                <Link href="/admin/dashboard">
                  <Button variant="outline" size="sm">
                    Admin
                  </Button>
                </Link>
              )}

              <Button variant="outline" size="icon" onClick={handleLogout} title="Logout">
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="outline" size="sm">
                  Login
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Sign Up</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
