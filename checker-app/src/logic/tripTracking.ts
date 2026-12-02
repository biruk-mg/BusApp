// The phone-side tracking rules. Plain functions only (no React, no phone objects), so they run
// in tests. The first part is the same code as apps/web/src/lib/tripTracking.ts (keep them in
// step); the server rules live in apps/api/src/lib/tracking.ts.

export type TripPhase = 'NOT_STARTED' | 'LIVE' | 'ENDED'

export function tripPhase(trip: { startedAt?: string | null; endedAt?: string | null }): TripPhase {
  if (trip.endedAt) return 'ENDED'
  if (trip.startedAt) return 'LIVE'
  return 'NOT_STARTED'
}

// The phone sends its newest position this often. The server allows 30 a minute.
export const SEND_EVERY_MS = 20_000
// After this long without a successful send, the checker is warned.
export const STALE_AFTER_MS = 2 * 60 * 1000

/** One GPS reading, as the phone gave it. */
export interface Fix {
  lat: number
  lng: number
  accuracy: number | null
  speed: number | null
  heading: number | null
  timestamp: number // milliseconds since 1970, from the phone
}

export interface PositionLike {
  coords: { latitude: number; longitude: number; accuracy: number | null; speed: number | null; heading: number | null }
  timestamp: number
}

const num = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : null)

export function fixFrom(pos: PositionLike): Fix {
  return {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
    accuracy: num(pos.coords.accuracy),
    speed: num(pos.coords.speed),
    heading: num(pos.coords.heading),
    timestamp: pos.timestamp,
  }
}

/**
 * The body for POST /checkin/trips/:id/location. The server refuses a speed or heading outside
 * its range, so a reading with a strange value is sent without that value instead of failing.
 */
export function positionBody(fix: Fix) {
  const body: { lat: number; lng: number; recordedAt: string; accuracy?: number; speed?: number; heading?: number } = {
    lat: Math.round(fix.lat * 1e6) / 1e6, // six decimals is about 10 cm, and it avoids 38.720000000000006
    lng: Math.round(fix.lng * 1e6) / 1e6,
    recordedAt: new Date(fix.timestamp).toISOString(),
  }
  if (fix.accuracy !== null && fix.accuracy >= 0 && fix.accuracy <= 100000) body.accuracy = Math.round(fix.accuracy)
  if (fix.speed !== null && fix.speed >= 0 && fix.speed <= 100) body.speed = Math.round(fix.speed * 10) / 10
  if (fix.heading !== null && fix.heading >= 0 && fix.heading <= 360) body.heading = Math.round(fix.heading)
  return body
}

/** Only a reading newer than the last one that was sent is worth sending (the server keeps one). */
export function isNewFix(fix: Fix | null, lastSentTimestamp: number): fix is Fix {
  return !!fix && fix.timestamp > lastSentTimestamp
}

export const secondsAgo = (from: number, now: number) => Math.max(0, Math.floor((now - from) / 1000))

/** "12 s", "3 min", "2 h" */
export function agoText(seconds: number): string {
  if (seconds < 60) return `${seconds} s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`
  return `${Math.floor(seconds / 3600)} h`
}

// ─── New in the app: working in the background ───────────────────────────────

/** The newest of the readings the phone handed over together (they can arrive in a batch). */
export function pickNewest(locations: PositionLike[]): PositionLike | null {
  let best: PositionLike | null = null
  for (const l of locations) if (!best || l.timestamp > best.timestamp) best = l
  return best
}

// A trip does not last a day. If sharing is still on after this, something went wrong
// (a forgotten End trip): stop, so a phone is never tracked by accident.
export const SESSION_MAX_MS = 24 * 60 * 60 * 1000
export const sessionExpired = (startedAt: number, now: number) => now - startedAt > SESSION_MAX_MS

export type Problem = 'NO_SIGNAL' | 'NOT_LIVE' | 'LOGIN' | 'NOT_ALLOWED' | 'REJECTED' | 'GPS'

export interface SharingStatus {
  lastSentAt: number | null
  accuracy: number | null
  /** Metres per second, from the GPS (shown as km/h) */
  speed?: number | null
  problem: Problem | null
}
export const EMPTY_STATUS: SharingStatus = { lastSentAt: null, accuracy: null, speed: null, problem: null }

export interface AfterFailure {
  /** RETRY: keep sharing, the next reading goes out in 20 s. STOP/LOGIN: sharing must end. */
  action: 'RETRY' | 'STOP' | 'LOGIN'
  problem: Problem
}

/**
 * What to do when sending a position failed. `status` is the HTTP status, or undefined when the
 * request never reached the server (no signal, server asleep).
 * - no answer, a timeout, a busy server or a server error: weak signal is normal on a bus, so keep going;
 * - 401: the login ended, so stop and ask for a new one;
 * - 403: this person may no longer do this, stop;
 * - 404 or 409: the trip is not live any more (ended, or never started), stop;
 * - any other refusal (a position the server did not accept): keep going, but say so.
 */
export function afterFailure(status: number | undefined): AfterFailure {
  if (status === undefined || status === 408 || status === 429 || status >= 500) return { action: 'RETRY', problem: 'NO_SIGNAL' }
  if (status === 401) return { action: 'LOGIN', problem: 'LOGIN' }
  if (status === 403) return { action: 'STOP', problem: 'NOT_ALLOWED' }
  if (status === 404 || status === 409) return { action: 'STOP', problem: 'NOT_LIVE' }
  return { action: 'RETRY', problem: 'REJECTED' }
}

export type Health = 'STARTING' | 'OK' | 'STALE' | 'PROBLEM'

/** What the big status block on the trip screen shows. */
export function sharingHealth(status: SharingStatus, startedAt: number, now: number): Health {
  if (status.problem && status.problem !== 'NO_SIGNAL') return 'PROBLEM'
  if (status.lastSentAt === null) return now - startedAt > STALE_AFTER_MS ? 'STALE' : 'STARTING'
  return now - status.lastSentAt > STALE_AFTER_MS ? 'STALE' : 'OK'
}

// ─── Dates and times, in Addis Ababa (UTC+3, no daylight saving) ─────────────

const ADDIS_OFFSET_MS = 3 * 60 * 60 * 1000

/** "2026-11-28" in Addis for a moment in time */
export const addisDate = (ms: number) => new Date(ms + ADDIS_OFFSET_MS).toISOString().slice(0, 10)

export function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** "07:30" in Addis for an ISO time from the server */
export const addisClock = (iso: string) => new Date(new Date(iso).getTime() + ADDIS_OFFSET_MS).toISOString().slice(11, 16)

// ─── Words and numbers for the screens ───────────────────────────────────────

/** GPS speed in metres per second to km/h, or null when the phone gave none. */
export const speedKmh = (metresPerSecond: number | null | undefined): number | null =>
  typeof metresPerSecond === 'number' && Number.isFinite(metresPerSecond) && metresPerSecond >= 0 ? Math.round(metresPerSecond * 3.6) : null

/** Whole minutes from `now` to a time (negative when it has passed). */
export const minutesUntil = (iso: string, now: number) => Math.round((new Date(iso).getTime() - now) / 60000)

/** "35 min", "2 h", "2 h 05 min" */
export function minutesText(total: number): string {
  const minutes = Math.max(0, Math.round(total))
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')} min`
}

/** How long a trip took, from two ISO times. Empty text when either is missing. */
export function durationText(fromIso: string | null | undefined, toIso: string | null | undefined): string {
  if (!fromIso || !toIso) return ''
  const minutes = (new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60000
  return Number.isFinite(minutes) && minutes >= 0 ? minutesText(minutes) : ''
}

/** A share of a whole, 0 to 100 */
export const percent = (part: number, whole: number) => (whole > 0 ? Math.max(0, Math.min(100, Math.round((part * 100) / whole))) : 0)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-11-29" as "29 Nov 2026" (English) or "29/11/2026" (Amharic: no month names to get wrong) */
export function formatDate(date: string, lang: 'en' | 'am'): string {
  const [y, m, d] = date.split('-').map(Number)
  return lang === 'en' ? `${d} ${MONTHS[m - 1]} ${y}` : `${d}/${m}/${y}`
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?'
