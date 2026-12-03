const API_BASE = ''

export function getToken() {
  return localStorage.getItem('pfel_token')
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('pfel_token', token)
  } else {
    localStorage.removeItem('pfel_token')
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (response.status === 204) {
    return null
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.detail || `Request failed (${response.status})`)
  }
  return data
}
