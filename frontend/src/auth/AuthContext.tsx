import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { api, getToken, setToken } from '@/lib/api'
import { setStoredLocale } from '@/i18n'
import { useTheme } from '@/theme/ThemeProvider'
import type { AuthResponse, User } from '@/types'

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => void
  updateUser: (user: User) => void
}

interface RegisterPayload {
  email: string
  password: string
  fullName: string
  baseCurrency: string
  locale: string
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const { i18n } = useTranslation()
  const { setTheme } = useTheme()

  const syncPreferences = (u: User) => {
    if (u.locale && u.locale !== i18n.language) {
      i18n.changeLanguage(u.locale)
      setStoredLocale(u.locale)
    }
    if (u.theme === 'light' || u.theme === 'dark') {
      setTheme(u.theme)
    }
  }

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setLoading(false)
      return
    }
    api
      .get<User>('/auth/me')
      .then((res) => {
        setUser(res.data)
        syncPreferences(res.data)
      })
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleAuth = (data: AuthResponse) => {
    setToken(data.token)
    setUser(data.user)
    syncPreferences(data.user)
  }

  const login = async (email: string, password: string) => {
    const res = await api.post<AuthResponse>('/auth/login', { email, password })
    handleAuth(res.data)
  }

  const register = async (payload: RegisterPayload) => {
    const res = await api.post<AuthResponse>('/auth/register', payload)
    handleAuth(res.data)
  }

  const logout = () => {
    setToken(null)
    setUser(null)
    window.location.href = '/login'
  }

  const updateUser = (u: User) => {
    setUser(u)
    syncPreferences(u)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
