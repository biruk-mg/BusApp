import * as Location from 'expo-location'
import { clearSession } from '../storage'

export const LOCATION_TASK = 'mugobus-checker-location'

/** Ends sharing for good: the phone stops reading GPS and forgets which trip it was for. */
export async function stopTracking(): Promise<void> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) await Location.stopLocationUpdatesAsync(LOCATION_TASK)
  } catch {
    /* nothing to stop */
  }
  await clearSession()
}
