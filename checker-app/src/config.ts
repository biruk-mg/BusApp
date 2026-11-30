// The API address is set when the app is built (EXPO_PUBLIC_API_URL), never typed into the app.
const raw = process.env.EXPO_PUBLIC_API_URL ?? ''

export const API_URL = raw.replace(/\/+$/, '')

/** A release build only talks to an https address; plain http is allowed while developing. */
export const API_READY = /^https:\/\/.+/.test(API_URL) || (__DEV__ && /^http:\/\/.+/.test(API_URL))
