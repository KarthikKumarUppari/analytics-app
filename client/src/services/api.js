import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor – attach JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor – handle 401 (but not proxy errors like 502)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const token = localStorage.getItem('token')
      // Don't redirect if using demo token
      if (token && token !== 'demo-token') {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

// ── Analytics ────────────────────────────────────────────────
export const fetchDashboard = (params) =>
  api.get('/analytics/dashboard', { params }).then((r) => r.data)

export const fetchRevenue = (params) =>
  api.get('/analytics/revenue', { params }).then((r) => r.data)

export const fetchCategories = (params) =>
  api.get('/analytics/categories', { params }).then((r) => r.data)

export const fetchProducts = (params) =>
  api.get('/analytics/products', { params }).then((r) => r.data)

export const fetchRegions = (params) =>
  api.get('/analytics/regions', { params }).then((r) => r.data)

export const fetchUserGrowth = (params) =>
  api.get('/analytics/user-growth', { params }).then((r) => r.data)

export const fetchTransactions = (params) =>
  api.get('/analytics/transactions', { params }).then((r) => r.data)

export const fetchKPIs = (params) =>
  api.get('/analytics/kpis', { params }).then((r) => r.data)

export const fetchHeatmap = (params) =>
  api.get('/analytics/heatmap', { params }).then((r) => r.data)

// ── Auth ─────────────────────────────────────────────────────
export const loginUser = (data) =>
  api.post('/auth/login', data).then((r) => r.data)

export const registerUser = (data) =>
  api.post('/auth/register', data).then((r) => r.data)

export const fetchCurrentUser = () =>
  api.get('/auth/me').then((r) => r.data)

export const refreshToken = () =>
  api.post('/auth/refresh').then((r) => r.data)

// ── Users ────────────────────────────────────────────────────
export const fetchUsers = (params) =>
  api.get('/users', { params }).then((r) => r.data)

export const fetchUserById = (id) =>
  api.get(`/users/${id}`).then((r) => r.data)

export const updateUser = (id, data) =>
  api.put(`/users/${id}`, data).then((r) => r.data)

export const deleteUser = (id) =>
  api.delete(`/users/${id}`).then((r) => r.data)

// ── Reports ──────────────────────────────────────────────────
export const generateReport = (data) =>
  api.post('/reports/generate', data, { responseType: 'blob' }).then((r) => r.data)

export default api
