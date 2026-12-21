// frontend/src/context/AuthContext.jsx
import React, {
  createContext,
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/api'
import { errorReason } from '../utils/errorText'

export const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checkError, setCheckError] = useState(null)
  // useNavigate gives a new function on every page change. Keeping the latest one
  // in a ref lets the session check below run once, not on every page.
  const navigate = useNavigate()
  const navigateRef = useRef(navigate)
  useEffect(() => { navigateRef.current = navigate }, [navigate])

  // Функція логауту
  const logout = useCallback(() => {
    delete api.defaults.headers.common.Authorization
    localStorage.removeItem('token')
    setUser(null)
    navigateRef.current('/login', { replace: true })
  }, [])

  // Перевірка токена на стартапі
  const checkSession = useCallback(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setLoading(false)
      return
    }

    api.defaults.headers.common.Authorization = `Bearer ${token}`

    api
      .get('/auth/me', { withCredentials: true })
      .then(({ data }) => {
        setUser(data.user)
      })
      .catch(err => {
        // Sign out only when the server says the session is no longer valid.
        // If the server is down, keep the session and let the person retry.
        const status = err.response?.status
        if (status === 401 || status === 403) logout()
        else setCheckError(errorReason(err))
      })
      .finally(() => {
        setLoading(false)
      })
  }, [logout])

  useEffect(() => { checkSession() }, [checkSession])

  const retry = () => {
    setCheckError(null)
    setLoading(true)
    checkSession()
  }

  // Інтерцептор для 401
  useEffect(() => {
    const interceptorId = api.interceptors.response.use(
      resp => resp,
      err => {
        if (err.response?.status === 401) {
          logout()
        }
        return Promise.reject(err)
      }
    )
    return () => api.interceptors.response.eject(interceptorId)
  }, [logout])

  // Функція логіну
  const login = async (phone, password) => {
    const { data } = await api.post(
      '/auth/login',
      { phone, password },
      { withCredentials: true }
    )
    const { token, user: payload } = data

    localStorage.setItem('token', token)
    api.defaults.headers.common.Authorization = `Bearer ${token}`
    setUser(payload)
    navigate('/', { replace: true })

    return payload
  }

  // Функція реєстрації
  const register = (userInfo) => {
    return api.post(
      '/auth/register',
      userInfo,
      { withCredentials: true }
    )
  }

  // Поки перевіряємо токен – нічого не рендеримо
  if (loading) return null

  if (checkError) {
    return (
      <div className="min-h-[100dvh] bg-grouped flex flex-col items-center justify-center text-center px-6" role="alert">
        <p className="text-title3 text-label">Магазин зараз недоступний</p>
        <p className="mt-1.5 max-w-sm text-subhead text-label-secondary">{checkError}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-5 h-11 px-5 rounded-full bg-tint text-white text-subhead font-semibold hover:bg-tint-pressed transition-colors"
        >
          Спробувати ще раз
        </button>
      </div>
    )
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
