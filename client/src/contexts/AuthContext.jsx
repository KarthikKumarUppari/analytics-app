import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { loginUser as apiLogin, registerUser as apiRegister, fetchCurrentUser } from '../services/api'

const AuthContext = createContext(null)

// Demo users management for when backend is unavailable
const getDemoUsers = () => {
  const users = localStorage.getItem('demo_users')
  if (users) {
    return JSON.parse(users)
  }
  const defaultUsers = [
    {
      _id: 'demo_admin_001',
      name: 'Admin User',
      email: 'admin@analytics.com',
      password: 'password123',
      role: 'admin',
      department: 'Engineering',
      isActive: true,
      avatar: null,
      createdAt: '2024-01-15T08:30:00Z',
    },
    {
      _id: 'demo_user_001',
      name: 'Demo Analyst',
      email: 'user@analytics.com',
      password: 'password123',
      role: 'analyst',
      department: 'Marketing',
      isActive: true,
      avatar: null,
      createdAt: '2024-01-15T09:00:00Z',
    }
  ]
  localStorage.setItem('demo_users', JSON.stringify(defaultUsers))
  return defaultUsers
}

const saveDemoUser = (newUser) => {
  const users = getDemoUsers()
  users.push(newUser)
  localStorage.setItem('demo_users', JSON.stringify(users))
}

// Check if the error means "backend is unavailable"
function isBackendUnavailable(err) {
  if (err.code === 'ERR_NETWORK' || err.message?.includes('Network Error')) return true
  const status = err.response?.status
  if (status === 502 || status === 503 || status === 504 || status === 0) return true
  // Vite proxy failures
  if (err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET') return true
  return false
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [loading, setLoading] = useState(true)

  const isAuthenticated = !!user && !!token

  // On mount, if token exists, fetch current user
  useEffect(() => {
    const initAuth = async () => {
      if (!token) {
        setLoading(false)
        return
      }
      // Check for demo mode token
      if (token === 'demo-token' || token.startsWith('demo-token-')) {
        const users = getDemoUsers()
        let userId = token.replace('demo-token-', '')
        if (userId === 'demo-token') userId = 'demo_admin_001'
        const foundUser = users.find(u => u._id === userId)
        if (foundUser) {
          const { password: _, ...userProfile } = foundUser
          setUser(userProfile)
        } else {
          // Token invalid or user not found
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          setToken(null)
          setUser(null)
        }
        setLoading(false)
        return
      }
      try {
        const data = await fetchCurrentUser()
        setUser(data.user || data)
      } catch {
        // Token invalid or backend down – try demo mode with stored user
        const storedUser = localStorage.getItem('user')
        if (storedUser) {
          setUser(JSON.parse(storedUser))
        } else {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          setToken(null)
          setUser(null)
        }
      } finally {
        setLoading(false)
      }
    }
    initAuth()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async (email, password) => {
    try {
      const data = await apiLogin({ email, password })
      const authToken = data.token
      const authUser = data.user || data
      localStorage.setItem('token', authToken)
      localStorage.setItem('user', JSON.stringify(authUser))
      setToken(authToken)
      setUser(authUser)
      return data
    } catch (err) {
      // If backend is down (502, network error, etc.), allow demo login
      if (isBackendUnavailable(err)) {
        const users = getDemoUsers()
        const normalizedEmail = email.trim().toLowerCase()
        const foundUser = users.find(u => u.email.toLowerCase() === normalizedEmail)
        
        if (!foundUser) {
          throw new Error('Account does not exist. Please register first.')
        }
        
        if (foundUser.password !== password) {
          throw new Error('Invalid email or password.')
        }
        
        const { password: _, ...userProfile } = foundUser
        const demoToken = `demo-token-${foundUser._id}`
        localStorage.setItem('token', demoToken)
        localStorage.setItem('user', JSON.stringify(userProfile))
        setToken(demoToken)
        setUser(userProfile)
        
        return { user: userProfile, token: demoToken, demo: true }
      }
      throw err
    }
  }, [])

  const register = useCallback(async (name, email, password) => {
    try {
      const data = await apiRegister({ name, email, password })
      const authToken = data.token
      const authUser = data.user || data
      localStorage.setItem('token', authToken)
      localStorage.setItem('user', JSON.stringify(authUser))
      setToken(authToken)
      setUser(authUser)
      return data
    } catch (err) {
      if (isBackendUnavailable(err)) {
        const users = getDemoUsers()
        const normalizedEmail = email.trim().toLowerCase()
        const emailExists = users.some(u => u.email.toLowerCase() === normalizedEmail)
        
        if (emailExists) {
          throw new Error('An account with this email already exists.')
        }
        
        const newUser = {
          _id: `demo_user_${Date.now()}`,
          name,
          email: normalizedEmail,
          password,
          role: 'analyst', // Default role for registered demo users (preventing admin role overlap)
          department: 'Marketing',
          isActive: true,
          avatar: null,
          createdAt: new Date().toISOString()
        }
        
        saveDemoUser(newUser)
        
        const { password: _, ...userProfile } = newUser
        const demoToken = `demo-token-${newUser._id}`
        localStorage.setItem('token', demoToken)
        localStorage.setItem('user', JSON.stringify(userProfile))
        setToken(demoToken)
        setUser(userProfile)
        
        return { user: userProfile, token: demoToken, demo: true }
      }
      throw err
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (updatedFields) => {
    const currentToken = localStorage.getItem('token')
    if (currentToken && (currentToken === 'demo-token' || currentToken.startsWith('demo-token-'))) {
      const users = getDemoUsers()
      let userId = currentToken.replace('demo-token-', '')
      if (userId === 'demo-token') userId = 'demo_admin_001'
      
      const userIndex = users.findIndex(u => u._id === userId)
      if (userIndex !== -1) {
        users[userIndex] = { ...users[userIndex], ...updatedFields }
        localStorage.setItem('demo_users', JSON.stringify(users))
        
        const { password: _, ...userProfile } = users[userIndex]
        setUser(userProfile)
        localStorage.setItem('user', JSON.stringify(userProfile))
        return userProfile
      }
    }
    // Simple state/local storage update fallback
    const updatedUser = { ...user, ...updatedFields }
    setUser(updatedUser)
    localStorage.setItem('user', JSON.stringify(updatedUser))
    return updatedUser
  }, [user])

  return (
    <AuthContext.Provider value={{ user, token, loading, isAuthenticated, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
