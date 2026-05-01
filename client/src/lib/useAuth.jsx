import { useState, useEffect, createContext, useContext } from 'react'
import api from '../lib/api'

const Ctx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!localStorage.getItem('token')) { setLoading(false); return }
    api.get('/auth/me').then(r => setUser(r.data)).catch(() => localStorage.clear()).finally(() => setLoading(false))
  }, [])

  async function login(email, password) {
    const r = await api.post('/auth/login', { email, password })
    localStorage.setItem('token', r.data.token)
    setUser(r.data.user)
    return r.data.user
  }

  async function signup(name, email, password, role) {
    const r = await api.post('/auth/signup', { name, email, password, role })
    localStorage.setItem('token', r.data.token)
    setUser(r.data.user)
    return r.data.user
  }

  function logout() {
    localStorage.clear()
    setUser(null)
  }

  return <Ctx.Provider value={{ user, loading, login, signup, logout }}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
