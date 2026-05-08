import crypto from "crypto"

const USERS_STORAGE_KEY = "users"

interface User {
  id: string
  email: string
  full_name: string
  phone?: string
  role: "buyer" | "seller" | "admin"
  avatar_url?: string
  is_active: boolean
  created_at: string
}

// Simple password hashing (in production, use bcrypt)
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex")
}

function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash
}

const DEMO_USERS = [
  {
    id: "demo-buyer1",
    email: "buyer@example.com",
    full_name: "John Buyer",
    phone: "+1234567890",
    role: "buyer" as const,
    is_active: true,
    created_at: new Date().toISOString(),
    password_hash: hashPassword("password123"),
  },
  {
    id: "demo-seller1",
    email: "seller@example.com",
    full_name: "Sarah Seller",
    phone: "+0987654321",
    role: "seller" as const,
    is_active: true,
    created_at: new Date().toISOString(),
    password_hash: hashPassword("password123"),
  },
  {
    id: "demo-admin1",
    email: "admin@example.com",
    full_name: "Admin User",
    phone: "+1122334455",
    role: "admin" as const,
    is_active: true,
    created_at: new Date().toISOString(),
    password_hash: hashPassword("password123"),
  },
]

function initializeDemoUsers() {
  if (typeof window === "undefined") return
  const existing = localStorage.getItem(USERS_STORAGE_KEY)
  if (!existing) {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(DEMO_USERS))
  }
}

export function createUser(
  email: string,
  password: string,
  fullName: string,
  role: "buyer" | "seller" | "admin" = "buyer",
): User {
  initializeDemoUsers()
  const id = crypto.randomUUID()
  const user: User = {
    id,
    email,
    full_name: fullName,
    role,
    is_active: true,
    created_at: new Date().toISOString(),
  }

  const users = getAllUsers()
  users.push({
    ...user,
    password_hash: hashPassword(password),
  })

  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
  return user
}

export function getAllUsers(): any[] {
  if (typeof window === "undefined") return []
  initializeDemoUsers()
  const data = localStorage.getItem(USERS_STORAGE_KEY)
  return data ? JSON.parse(data) : []
}

export function getUserByEmail(email: string): User | null {
  const users = getAllUsers()
  const user = users.find((u: any) => u.email === email)
  if (!user) return null

  const { password_hash, ...userWithoutPassword } = user
  return userWithoutPassword
}

export function authenticateUser(email: string, password: string): User | null {
  const users = getAllUsers()
  const user = users.find((u: any) => u.email === email)

  if (!user || !verifyPassword(password, user.password_hash)) {
    return null
  }

  const { password_hash, ...userWithoutPassword } = user
  return userWithoutPassword
}

export function getCurrentUser(): User | null {
  if (typeof window === "undefined") return null
  const data = localStorage.getItem("currentUser")
  return data ? JSON.parse(data) : null
}

export function setCurrentUser(user: User): void {
  localStorage.setItem("currentUser", JSON.stringify(user))
}

export function logout(): void {
  localStorage.removeItem("currentUser")
}
