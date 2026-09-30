import { createContext, useCallback, useMemo, useState } from 'react'

const TOKEN_KEY = 'credit-token'
const USER_KEY = 'credit-user'

export const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return { username: '', email: '', role: '' }
    const parsed = JSON.parse(raw)
    return {
      username: parsed.username || '',
      email: parsed.email || '',
      role: parsed.role || '',
    }
  } catch {
    return { username: '', email: '', role: '' }
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [user, setUser] = useState(readStoredUser)

  const login = useCallback((session) => {
    const nextToken = session.token || ''
    const nextUser = {
      username: session.username || '',
      email: session.email || '',
      role: session.role || '',
    }
    setToken(nextToken)
    setUser(nextUser)
    if (nextToken) localStorage.setItem(TOKEN_KEY, nextToken)
    else localStorage.removeItem(TOKEN_KEY)
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
  }, [])

  const logout = useCallback(() => {
    setToken('')
    setUser({ username: '', email: '', role: '' })
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [token, user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
