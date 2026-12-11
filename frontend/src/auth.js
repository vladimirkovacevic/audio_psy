// Credentials are entered by the user at login and kept only in this browser.
// Nothing secret is compiled into the frontend bundle.
const AUTH_KEY = 'audio_psy_auth'
const USER_KEY = 'audio_psy_user'

const encode = (username, password) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(`${username}:${password}`)))

export const getAuthHeader = () => {
  try {
    const token = localStorage.getItem(AUTH_KEY)
    return token ? 'Basic ' + token : ''
  } catch {
    return ''
  }
}

export const authHeaders = () => {
  const header = getAuthHeader()
  return header ? { Authorization: header } : {}
}

export const hasAuth = () => !!getAuthHeader()

export const getSavedUser = () => {
  try {
    return localStorage.getItem(USER_KEY)
  } catch {
    return null
  }
}

export const clearAuth = () => {
  try {
    localStorage.removeItem(AUTH_KEY)
    localStorage.removeItem(USER_KEY)
  } catch {
    // ignore
  }
}

// Verifies credentials against the backend; stores them only on success.
// Returns 'ok', 'invalid', or 'error'.
export const login = async (backendUrl, username, password) => {
  const token = encode(username, password)
  try {
    const response = await fetch(`${backendUrl}/api/auth/check`, {
      headers: { Authorization: 'Basic ' + token },
    })
    if (response.status === 401) return 'invalid'
    if (!response.ok) return 'error'
    localStorage.setItem(AUTH_KEY, token)
    localStorage.setItem(USER_KEY, username)
    return 'ok'
  } catch {
    return 'error'
  }
}

// Checks that the stored credentials are still accepted (e.g. after a password change).
export const verifyAuth = async (backendUrl) => {
  if (!hasAuth()) return false
  try {
    const response = await fetch(`${backendUrl}/api/auth/check`, { headers: authHeaders() })
    if (response.status === 401) return false
    return true // network/server errors: keep the session, requests will surface errors
  } catch {
    return true
  }
}
