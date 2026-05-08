// Updated auth functions that use API instead of localStorage

import { authAPI } from './api'

export interface User {
  id: string
  email: string
  full_name: string
  role: 'buyer' | 'seller' | 'admin'
  phone?: string
  avatar_url?: string
  token?: string
}

export async function loginUser(email: string, password: string): Promise<User> {
  const response = await authAPI.login(email, password)
  
  // Store token in localStorage for WebSocket
  if (typeof window !== 'undefined') {
    localStorage.setItem('user-token', response.token)
    localStorage.setItem('current-user', JSON.stringify(response.user))
  }
  
  return { ...response.user, token: response.token }
}

export async function registerUser(
  email: string,
  password: string,
  fullName: string,
  role: 'buyer' | 'seller' = 'buyer',
  phone?: string
): Promise<User> {
  const response = await authAPI.register({ email, password, fullName, role, phone })
  
  // Store token in localStorage for WebSocket
  if (typeof window !== 'undefined') {
    localStorage.setItem('user-token', response.token)
    localStorage.setItem('current-user', JSON.stringify(response.user))
  }
  
  return { ...response.user, token: response.token }
}

export function getCurrentUser(): User | null {
  if (typeof window === 'undefined') return null
  
  const userStr = localStorage.getItem('current-user')
  const token = localStorage.getItem('user-token')
  
  if (!userStr || !token) return null
  
  try {
    const user = JSON.parse(userStr)
    return { ...user, token }
  } catch {
    return null
  }
}

export function logout(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('current-user')
    localStorage.removeItem('user-token')
    // Also clear guest cart
    sessionStorage.removeItem('guest-cart')
  }
  
  // Call logout API
  authAPI.logout().catch(console.error)
}

export function setCurrentUser(user: User): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('current-user', JSON.stringify(user))
    if (user.token) {
      localStorage.setItem('user-token', user.token)
    }
  }
}
