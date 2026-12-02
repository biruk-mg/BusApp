import * as TaskManager from 'expo-task-manager'
import type * as Location from 'expo-location'
import { sendLocation } from '../api'
import { afterFailure, fixFrom, isNewFix, pickNewest, positionBody, sessionExpired } from '../logic/tripTracking'
import { getSession, getToken, patchStatus, saveStatus, updateSession } from '../storage'
import { LOCATION_TASK, stopTracking } from './shared'

/**
 * The job the phone runs for every batch of GPS readings, with the screen on or off. It must be
 * defined when the app starts (index.ts imports this file first), because the phone can start the
 * app's code just to run it. It reads everything from storage, never from the app's memory.
 *
 * A reading that cannot be sent (no signal) is simply dropped: the server keeps only the newest
 * position, and the next reading goes out 20 seconds later.
 */
TaskManager.defineTask<{ locations?: Location.LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
  try {
    if (error) {
      await patchStatus({ problem: 'GPS' })
      return
    }
    const session = await getSession()
    // Nothing to share, or sharing for more than a day: stop, so a phone is never tracked by accident
    if (!session || sessionExpired(session.startedAt, Date.now())) {
      await stopTracking()
      return
    }

    const newest = pickNewest(data?.locations ?? [])
    if (!newest) return
    const fix = fixFrom(newest)
    if (!isNewFix(fix, session.lastSentTimestamp)) return

    const token = await getToken()
    if (!token) {
      await patchStatus({ problem: 'LOGIN' })
      await stopTracking()
      return
    }

    const result = await sendLocation(token, session.tripId, positionBody(fix))
    if (result.ok) {
      await updateSession({ lastSentTimestamp: fix.timestamp })
      await saveStatus({ lastSentAt: Date.now(), accuracy: fix.accuracy, speed: fix.speed, problem: null })
      return
    }
    const next = afterFailure(result.status)
    await patchStatus({ problem: next.problem })
    if (next.action !== 'RETRY') await stopTracking()
  } catch {
    // Never throw into the phone's task runner
  }
})
