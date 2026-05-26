// Custom hooks cho auth state
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface AuthUser {
  sub: string
  username: string
  role: string
}

function parseJwt(token: string): AuthUser | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(window.atob(base64))
  } catch {
    return null
  }
}

export function useAuth() {
  const router = useRouter()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/')
      return
    }
    const parsed = parseJwt(token)
    if (!parsed) {
      localStorage.removeItem('token')
      router.push('/')
      return
    }
    setUser(parsed)
    setLoading(false)
  }, [router])

  const logout = () => {
    localStorage.removeItem('token')
    router.push('/')
  }

  const isAdmin   = user?.role === 'admin'
  const isAnalyst = user?.role === 'analyst' || isAdmin

  return { user, loading, logout, isAdmin, isAnalyst }
}
