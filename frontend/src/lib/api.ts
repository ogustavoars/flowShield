export interface AuthUser {
  id: string
  nome: string
  email: string
  perfil: string
  permissoes: string[]
}

const TOKEN_KEY = 'flowshield_token'
const USER_KEY = 'flowshield_user'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try { return JSON.parse(raw) as AuthUser } catch { return null }
}

export function saveSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function hasPermission(user: AuthUser | null, perm: string): boolean {
  if (!user) return false
  return user.permissoes.includes('*') || user.permissoes.includes(perm)
}

export async function apiFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {})
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json')
  const token = getStoredToken()
  if (token && !headers.has('Authorization') && !headers.has('X-API-Key')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  const url = path.startsWith('/api') ? path : `/api${path.startsWith('/') ? path : `/${path}`}`
  const res = await fetch(url, { ...init, headers })
  if (res.status === 401 && !path.includes('/auth/login') && !headers.has('X-API-Key')) {
    clearSession()
    window.dispatchEvent(new Event('flowshield:unauthorized'))
  }
  const ct = res.headers.get('Content-Type') || ''
  if (!res.ok) {
    let msg = `Erro HTTP ${res.status}`
    if (ct.includes('application/json')) {
      const err = await res.json().catch(() => ({}))
      msg = err.detail ? (typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail)) : msg
    }
    throw new Error(msg)
  }
  if (ct.includes('text/csv')) return (await res.text()) as unknown as T
  return (await res.json()) as T
}

export const formatBRL = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)

export const formatDateTime = (iso?: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${d.toLocaleDateString('pt-BR')} · ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
}