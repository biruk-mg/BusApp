import * as SecureStore from 'expo-secure-store'
import type { AppUser } from './api'
import { EMPTY_STATUS, type SharingStatus } from './logic/tripTracking'

// Everything the app remembers lives in the phone's secure storage (the Android Keystore), because
// the login token is in it. The background task runs without any screen, so it reads from here
// and never from the app's memory.

export type Lang = 'en' | 'am'

export interface Session {
  tripId: string
  /** "Addis Ababa to Hossana", shown in the phone's sharing notification */
  label: string
  startedAt: number
  /** Time of the last reading that was sent, so the same one is never sent twice */
  lastSentTimestamp: number
}

const KEY = { token: 'token', user: 'user', lang: 'lang', setup: 'setupDone', session: 'session', status: 'status' } as const

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await SecureStore.getItemAsync(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}
const writeJson = (key: string, value: unknown) => SecureStore.setItemAsync(key, JSON.stringify(value))
const remove = (key: string) => SecureStore.deleteItemAsync(key).catch(() => {})

export const getToken = async (): Promise<string | null> => SecureStore.getItemAsync(KEY.token).catch(() => null)
export const getUser = () => readJson<AppUser>(KEY.user)
export async function saveAuth(token: string, user: AppUser) {
  await SecureStore.setItemAsync(KEY.token, token)
  await writeJson(KEY.user, user)
}
export async function clearAuth() {
  await remove(KEY.token)
  await remove(KEY.user)
}

export async function getLang(): Promise<Lang> {
  const value = await SecureStore.getItemAsync(KEY.lang).catch(() => null)
  return value === 'am' ? 'am' : 'en'
}
export const saveLang = (lang: Lang) => SecureStore.setItemAsync(KEY.lang, lang)

export async function isSetupDone(): Promise<boolean> {
  return (await SecureStore.getItemAsync(KEY.setup).catch(() => null)) === '1'
}
export const markSetupDone = () => SecureStore.setItemAsync(KEY.setup, '1')

export const getSession = () => readJson<Session>(KEY.session)
export const saveSession = (session: Session) => writeJson(KEY.session, session)
export const clearSession = () => remove(KEY.session)
export async function updateSession(patch: Partial<Session>) {
  const current = await getSession()
  if (current) await saveSession({ ...current, ...patch })
}

export async function getStatus(): Promise<SharingStatus> {
  return { ...EMPTY_STATUS, ...((await readJson<SharingStatus>(KEY.status)) ?? {}) }
}
export const saveStatus = (status: SharingStatus) => writeJson(KEY.status, status)
export async function patchStatus(patch: Partial<SharingStatus>) {
  await saveStatus({ ...(await getStatus()), ...patch })
}
export const resetStatus = () => saveStatus(EMPTY_STATUS)
