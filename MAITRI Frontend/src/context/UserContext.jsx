import { createContext, useContext, useState, useEffect } from 'react'
import ApiService from '../services/api'

const UserContext = createContext()

// Export UserContext so it can be imported in other components
export { UserContext }

export const useUser = () => {
  const context = useContext(UserContext)
  if (!context) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)

  // Load user data and token from localStorage on app start
  useEffect(() => {
    const savedUser = localStorage.getItem('maitriUser')
    const savedToken = localStorage.getItem('maitriToken')
    
    console.log('🔄 Loading saved auth state:', {
      hasUser: !!savedUser,
      hasToken: !!savedToken
    })
    
    if (savedUser && savedToken) {
      try {
        const userData = JSON.parse(savedUser)
        
        // Validate that the token is not empty or invalid
        if (savedToken === 'null' || savedToken === 'undefined' || savedToken.trim() === '') {
          console.warn('⚠️ Invalid token found, clearing auth state')
          localStorage.removeItem('maitriUser')
          localStorage.removeItem('maitriToken')
        } else {
          setUser(userData)
          setToken(savedToken)
          setIsAuthenticated(true)
          console.log('✅ Auth state restored:', { userId: userData.id, email: userData.email })
        }
      } catch (error) {
        console.error('❌ Error parsing saved user data:', error)
        localStorage.removeItem('maitriUser')
        localStorage.removeItem('maitriToken')
      }
    }
    
    setInitialLoading(false)
  }, [])

  const login = async (email, password) => {
    setLoading(true)
    try {
      const response = await ApiService.login(email, password)
      
      // Check if user is admin - don't store in UserContext if admin
      const userRole = response.user.role?.toUpperCase()
      if (userRole === 'ADMIN') {
        // Return success but don't store in regular user context
        // Admin login will be handled in Login.jsx
        return { success: true, user: response.user, token: response.token }
      }
      
      const userData = {
        id: response.user.id,
        name: response.user.name,  // Backend returns 'name', not 'fullName'
        email: response.user.email,
        age: response.user.age
      }
      
      setUser(userData)
      setToken(response.token)
      setIsAuthenticated(true)
      
      localStorage.setItem('maitriUser', JSON.stringify(userData))
      localStorage.setItem('maitriToken', response.token)
      
      return { success: true, data: response }
    } catch (error) {
      console.error('Login failed:', error)
      return { success: false, error: error.message || 'Login failed. Please check your credentials.' }
    } finally {
      setLoading(false)
    }
  }

  const signup = async (userData) => {
    setLoading(true)
    try {
      const response = await ApiService.register(userData)
      
      const userInfo = {
        id: response.user.id,
        name: response.user.name,  // Backend returns 'name', not 'fullName'
        email: response.user.email,
        age: response.user.age
      }
      
      setUser(userInfo)
      setToken(response.token)
      setIsAuthenticated(true)
      
      localStorage.setItem('maitriUser', JSON.stringify(userInfo))
      localStorage.setItem('maitriToken', response.token)
      
      return { success: true, data: response }
    } catch (error) {
      console.error('Signup failed:', error)
      return { success: false, error: error.message || 'Registration failed. Please try again.' }
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    setIsAuthenticated(false)
    localStorage.removeItem('maitriUser')
    localStorage.removeItem('maitriToken')
  }

  const updateUser = (updatedData) => {
    const newUserData = { ...user, ...updatedData }
    setUser(newUserData)
    localStorage.setItem('maitriUser', JSON.stringify(newUserData))
  }

  const checkEmailExists = async (email) => {
    try {
      const response = await ApiService.checkEmail(email)
      // Backend returns { success: true, available: boolean, message: string }
      return { exists: !response.available }
    } catch (error) {
      console.log('Email check error:', error.message)
      // For any errors, we'll assume email doesn't exist and let registration proceed
      console.warn('Email check failed, proceeding with registration:', error.message)
      return { exists: false }
    }
  }

  return (
    <UserContext.Provider value={{
      user,
      isAuthenticated,
      token,
      loading,
      initialLoading,
      login,
      signup,
      logout,
      updateUser,
      checkEmailExists
    }}>
      {children}
    </UserContext.Provider>
  )
}
