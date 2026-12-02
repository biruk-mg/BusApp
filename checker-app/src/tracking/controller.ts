import * as Location from 'expo-location'
import { SEND_EVERY_MS } from '../logic/tripTracking'
import { getSession, resetStatus, saveSession } from '../storage'
import { LOCATION_TASK, stopTracking } from './shared'

export { stopTracking as stopSharing }

export interface PermissionState {
  foreground: boolean
  background: boolean
}

export async function readPermissions(): Promise<PermissionState> {
  const [fg, bg] = await Promise.all([Location.getForegroundPermissionsAsync(), Location.getBackgroundPermissionsAsync()])
  return { foreground: fg.granted, background: bg.granted }
}

/** Why sharing cannot start yet. OK means it can. */
export type Readiness = 'OK' | 'FOREGROUND_DENIED' | 'BACKGROUND_DENIED' | 'GPS_OFF'

/**
 * Asks for what sharing needs: location while the app is open, then "all the time" (Android asks
 * for these one after the other), and checks that GPS is on. If the person said "no" before, the
 * phone does not ask again; the screen then sends them to the settings.
 */
export async function askForLocation(): Promise<Readiness> {
  let fg = await Location.getForegroundPermissionsAsync()
  if (!fg.granted) fg = await Location.requestForegroundPermissionsAsync()
  if (!fg.granted) return 'FOREGROUND_DENIED'

  let bg = await Location.getBackgroundPermissionsAsync()
  if (!bg.granted) bg = await Location.requestBackgroundPermissionsAsync()
  if (!bg.granted) return 'BACKGROUND_DENIED'

  if (!(await Location.hasServicesEnabledAsync())) return 'GPS_OFF'
  return 'OK'
}

/** The same check as askForLocation, but it never asks: used to show "location is ready". */
export async function checkReadiness(): Promise<Readiness> {
  const { foreground, background } = await readPermissions()
  if (!foreground) return 'FOREGROUND_DENIED'
  if (!background) return 'BACKGROUND_DENIED'
  if (!(await Location.hasServicesEnabledAsync())) return 'GPS_OFF'
  return 'OK'
}

/** Starts reading GPS in the background, with the notification Android requires while it does. */
export async function startSharing(trip: { id: string; label: string }): Promise<void> {
  await saveSession({ tripId: trip.id, label: trip.label, startedAt: Date.now(), lastSentTimestamp: 0 })
  await resetStatus()
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: SEND_EVERY_MS,
    distanceInterval: 0,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: "MugoBus is sharing this bus's location",
      notificationBody: trip.label,
      notificationColor: '#C0392B',
      killServiceOnDestroy: false,
    },
  })
}

/** True while this phone is really reading GPS for this trip. */
export async function isSharingTrip(tripId: string): Promise<boolean> {
  const session = await getSession()
  if (!session || session.tripId !== tripId) return false
  try {
    return await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)
  } catch {
    return false
  }
}
