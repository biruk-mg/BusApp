import { API_URL } from './config'

/** What the server answers on login for a staff member (the fields the app uses). */
export interface AppUser {
  id: string
  name: string
  phone: string
  role: string
  mustChangePassword: boolean
  staff: { role: 'MANAGER' | 'SELLER' | 'CHECKER'; operatorId: string; companyName: string; suspended: boolean } | null
}

export interface CheckinTrip {
  id: string
  departureTime: string
  arrivalTime: string
  status: 'OPEN' | 'CLOSED'
  startedAt: string | null
  endedAt: string | null
  route: { fromCity: string; toCity: string }
  bus: { plateNumber: string; busType: string; totalSeats: number }
  soldSeats: number
  boardedSeats: number
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status?: number; message: string }

interface CallOptions {
  method?: 'GET' | 'POST'
  token?: string | null
  body?: unknown
  timeoutMs?: number
}

// The free server can take about a minute to wake up, so the default wait is long. The location
// sender uses a short one: a position that is late is worse than a position that is dropped.
async function call<T>(path: string, { method = 'GET', token, body, timeoutMs = 70_000 }: CallOptions = {}): Promise<ApiResult<T>> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
    let json: { success?: boolean; data?: T; error?: string; message?: string } | null = null
    try {
      json = await response.json()
    } catch {
      json = null
    }
    if (response.ok && json?.success !== false) return { ok: true, data: (json?.data ?? json) as T }
    return { ok: false, status: response.status, message: json?.error ?? json?.message ?? `Error ${response.status}` }
  } catch {
    return { ok: false, message: 'No connection' }
  } finally {
    clearTimeout(timer)
  }
}

export const login = (phone: string, password: string) =>
  call<{ token: string; user: AppUser }>('/auth/login', { method: 'POST', body: { phone: phone.trim(), password } })

export const listTrips = (token: string, date: string) =>
  call<{ trips: CheckinTrip[] }>(`/checkin/trips?date=${encodeURIComponent(date)}`, { token })

export const startTrip = (token: string, tripId: string) => call<unknown>(`/checkin/trips/${tripId}/start`, { method: 'POST', token })

export const endTrip = (token: string, tripId: string) => call<unknown>(`/checkin/trips/${tripId}/end`, { method: 'POST', token })

export const sendLocation = (token: string, tripId: string, body: unknown) =>
  call<{ stored: boolean }>(`/checkin/trips/${tripId}/location`, { method: 'POST', token, body, timeoutMs: 15_000 })

/** Only checkers and managers of an active company can use this app. Returns why not, or null. */
export function whyNotAllowed(user: AppUser): 'NOT_STAFF' | 'SUSPENDED' | 'CHANGE_PASSWORD' | null {
  if (user.role !== 'OPERATOR' || !user.staff || (user.staff.role !== 'CHECKER' && user.staff.role !== 'MANAGER')) return 'NOT_STAFF'
  if (user.staff.suspended) return 'SUSPENDED'
  if (user.mustChangePassword) return 'CHANGE_PASSWORD'
  return null
}
