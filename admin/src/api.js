import axios from 'axios'

const ACCESS_TOKEN_KEY = 'studio-admin-access-token'
const REFRESH_TOKEN_KEY = 'studio-admin-refresh-token'
const USER_KEY = 'studio-admin-user'
const apiBaseURL = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000/api/v1' : '/api/v1')

export const tokenStore = {
  get: () => sessionStorage.getItem(ACCESS_TOKEN_KEY),
  refresh: () => sessionStorage.getItem(REFRESH_TOKEN_KEY),
  set({ accessToken, refreshToken, user }) {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
    sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    if (user) sessionStorage.setItem(USER_KEY, JSON.stringify(user))
  },
  user() {
    try {
      return JSON.parse(sessionStorage.getItem(USER_KEY) || 'null')
    } catch {
      return null
    }
  },
  clear() {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY)
    sessionStorage.removeItem(REFRESH_TOKEN_KEY)
    sessionStorage.removeItem(USER_KEY)
  },
}

export const api = axios.create({
  baseURL: apiBaseURL,
  headers: { Accept: 'application/json' },
})

const refreshClient = axios.create({
  baseURL: apiBaseURL,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
})
let refreshPromise = null

function expireSession() {
  tokenStore.clear()
  window.dispatchEvent(new Event('admin:unauthorized'))
}

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => {
    const body = response.data
    if (body && typeof body === 'object' && body.success === false) {
      const error = new Error(body.message || 'The request was not successful.')
      error.response = response
      error.apiErrors = body.errors
      return Promise.reject(error)
    }
    return response
  },
  async (error) => {
    const config = error.config
    const url = config?.url || ''
    if (error.response?.status !== 401 || !config || config._retried ||
        ['/auth/login', '/auth/refresh', '/auth/logout'].some((path) => url.includes(path))) {
      return Promise.reject(error)
    }
    const refreshToken = tokenStore.refresh()
    if (!refreshToken) {
      expireSession()
      return Promise.reject(error)
    }

    config._retried = true
    try {
      if (!refreshPromise) {
        refreshPromise = refreshClient.post('/auth/refresh', { refreshToken }).then((response) => {
          const data = unwrap(response)
          if (!data?.accessToken || !data?.refreshToken) throw new Error('The refresh response did not include both tokens.')
          tokenStore.set({ ...data, user: tokenStore.user() })
          return data.accessToken
        }).finally(() => { refreshPromise = null })
      }
      const accessToken = await refreshPromise
      config.headers.Authorization = `Bearer ${accessToken}`
      return api(config)
    } catch (refreshError) {
      expireSession()
      return Promise.reject(refreshError)
    }
  },
)

export function unwrap(response) {
  const body = response?.data
  if (body && typeof body === 'object' && 'success' in body) {
    if (body.success !== true) throw new Error(body.message || 'The request was not successful.')
    return body.data
  }
  return body
}

export function errorMessage(error) {
  if (!error?.response) {
    if (error?.message === 'Network Error') return 'Could not reach the API. Check the API URL and network connection.'
    return error?.message || 'An unexpected error occurred.'
  }
  const body = error.response.data
  const errors = error.apiErrors || body?.errors
  let detail = ''
  if (Array.isArray(errors)) detail = errors.map((item) => item?.message || item).join(', ')
  else if (errors && typeof errors === 'object') {
    detail = Object.values(errors).flat().filter(Boolean).join(', ')
  } else if (typeof errors === 'string') detail = errors
  return [body?.message || error.message, detail].filter(Boolean).join(' — ')
}

export function getResourceRows(data) {
  if (Array.isArray(data)) return data
  if (!data || typeof data !== 'object') return []
  for (const key of ['items', 'records', 'results']) {
    if (Array.isArray(data[key])) return data[key]
  }
  return []
}

export function getPagination(response, data, fallbackPage, fallbackPerPage, rowCount) {
  const raw = response?.data?.pagination || data?.pagination || {}
  const currentPage = Number(raw.current_page ?? raw.page ?? raw.currentPage ?? fallbackPage) || 1
  const perPage = Number(raw.per_page ?? raw.perPage ?? raw.limit ?? fallbackPerPage) || fallbackPerPage
  const total = Number(raw.total ?? raw.total_count ?? raw.totalCount ?? rowCount) || 0
  const lastPage = Number(raw.last_page ?? raw.lastPage ?? raw.totalPages ?? raw.total_pages ?? raw.pages ?? Math.ceil(total / perPage)) || 1
  return { currentPage, perPage, total, lastPage }
}

