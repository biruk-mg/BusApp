import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { endTrip, startTrip, type CheckinTrip } from '../api'
import type { T } from '../i18n'
import {
  EMPTY_STATUS, addisClock, agoText, secondsAgo, sharingHealth, tripPhase, type Health, type Problem, type SharingStatus,
} from '../logic/tripTracking'
import { getSession, getStatus, type Session } from '../storage'
import { color, radius } from '../theme'
import { askForLocation, isSharingTrip, startSharing, stopSharing } from '../tracking/controller'
import { Banner, Button, Card, Chip, toneOf } from '../ui'

const healthTone: Record<Health, 'info' | 'ok' | 'warn' | 'bad'> = { STARTING: 'info', OK: 'ok', STALE: 'warn', PROBLEM: 'bad' }

export default function TripScreen({ t, trip: initial, token, onBack, onLoginNeeded, onChanged }: {
  t: T
  trip: CheckinTrip
  token: string
  onBack: () => void
  onLoginNeeded: () => void
  onChanged: (trip: CheckinTrip) => void
}) {
  const insets = useSafeAreaInsets()
  const [trip, setTrip] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [running, setRunning] = useState(false) // this phone is really reading GPS for this trip
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState<SharingStatus>(EMPTY_STATUS)
  const [now, setNow] = useState(Date.now())
  const alive = useRef(true)

  const phase = tripPhase(trip)
  const label = `${trip.route.fromCity} → ${trip.route.toCity}`

  // The sending happens in the background task; this screen only looks at what it recorded.
  const look = useCallback(async () => {
    const [isRunning, s, st] = await Promise.all([isSharingTrip(trip.id), getSession(), getStatus()])
    if (!alive.current) return
    setRunning(isRunning)
    setSession(s && s.tripId === trip.id ? s : null)
    setStatus(st)
    setNow(Date.now())
  }, [trip.id])

  useEffect(() => {
    alive.current = true
    look()
    const timer = setInterval(look, 2000)
    return () => {
      alive.current = false
      clearInterval(timer)
    }
  }, [look])

  const update = (next: CheckinTrip) => {
    setTrip(next)
    onChanged(next)
  }

  /** Checks location is allowed and GPS is on. If not, tells the person what to do. */
  async function ready(): Promise<boolean> {
    const result = await askForLocation()
    if (result === 'OK') return true
    if (result === 'GPS_OFF') setMessage(t('gpsOff'))
    else {
      setMessage(t('fixPermission'))
      Alert.alert(t('permissionNeeded'), t('fixPermission'), [{ text: t('cancel'), style: 'cancel' }, { text: t('setupOpenSettings'), onPress: () => Linking.openSettings() }])
    }
    return false
  }

  async function start() {
    setBusy(true)
    setMessage(null)
    try {
      // First make sure sharing can work, so a started trip is never left without GPS
      if (!(await ready())) return
      const result = await startTrip(token, trip.id)
      if (!result.ok) {
        if (result.status === 401) return onLoginNeeded()
        // Already started (from the website or another phone): fine, this phone can share it
        if (result.status !== 409) return setMessage(result.status === undefined ? t('noConnection') : result.message)
      }
      update({ ...trip, startedAt: trip.startedAt ?? new Date().toISOString() })
      await startSharing({ id: trip.id, label })
      await look()
    } finally {
      setBusy(false)
    }
  }

  async function shareHere() {
    setBusy(true)
    setMessage(null)
    try {
      if (!(await ready())) return
      await startSharing({ id: trip.id, label })
      await look()
    } finally {
      setBusy(false)
    }
  }

  function confirmEnd() {
    Alert.alert(t('endTitle'), t('endBody'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('yesEnd'), style: 'destructive', onPress: end },
    ])
  }

  async function end() {
    setBusy(true)
    setMessage(null)
    try {
      const result = await endTrip(token, trip.id)
      if (!result.ok && result.status === 401) return onLoginNeeded()
      // 409: already ended somewhere else. Sharing must stop either way. Any other failure keeps sharing on.
      if (!result.ok && result.status !== 409) return setMessage(result.status === undefined ? t('noConnection') : result.message)
      await stopSharing()
      update({ ...trip, endedAt: trip.endedAt ?? new Date().toISOString() })
      await look()
    } finally {
      setBusy(false)
    }
  }

  const sharing = phase === 'LIVE' && running && session
  const health: Health = sharing && session ? sharingHealth(status, session.startedAt, now) : 'PROBLEM'
  const problemText: Record<Problem, string> = {
    NO_SIGNAL: t('noSignalFor', { x: '' }), NOT_LIVE: t('tripNotLive'), LOGIN: t('loginAgain'), NOT_ALLOWED: t('notAllowed'), REJECTED: t('rejected'), GPS: t('gpsOff'),
  }
  const tone = toneOf[healthTone[health]]

  let headline = t('sharing')
  let detail = ''
  if (sharing && session) {
    if (health === 'STARTING') { headline = t('starting') }
    else if (health === 'OK') detail = status.lastSentAt ? t('lastSent', { x: agoText(secondsAgo(status.lastSentAt, now)) }) : ''
    else if (health === 'STALE') {
      headline = t('noSignalFor', { x: agoText(secondsAgo(status.lastSentAt ?? session.startedAt, now)) })
      detail = status.lastSentAt ? t('lastSent', { x: agoText(secondsAgo(status.lastSentAt, now)) }) : ''
    } else headline = status.problem ? problemText[status.problem] : t('stopped')
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.bg }} contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 14 }}>
      <Button label={`‹ ${t('back')}`} variant='outline' onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 44 }} />

      <Card>
        <Text style={styles.route}>{label}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 8 }}>
          <View>
            <Text style={styles.meta}>{trip.bus.plateNumber} · {trip.bus.totalSeats} seats</Text>
            <Text style={styles.meta}>{trip.soldSeats} {t('seatsSold')} · {trip.boardedSeats} {t('boarded')}</Text>
          </View>
          <Text style={styles.time}>{addisClock(trip.departureTime)}</Text>
        </View>
        <View style={{ marginTop: 12 }}><Chip label={phase === 'LIVE' ? t('live') : phase === 'ENDED' ? t('ended') : t('notStarted')} tone={phase === 'LIVE' ? 'ok' : 'info'} /></View>
      </Card>

      {message && <Banner tone='warn' text={message} />}

      {phase === 'NOT_STARTED' && (
        <>
          <Button label={t('startTrip')} onPress={start} loading={busy} style={{ minHeight: 72 }} />
          <Text style={styles.note}>{t('startWindow')}</Text>
        </>
      )}

      {phase === 'LIVE' && (
        <>
          <View style={[styles.status, { backgroundColor: sharing ? tone.bg : toneOf.bad.bg }]}>
            <Text style={[styles.statusHead, { color: sharing ? tone.fg : toneOf.bad.fg }]}>{sharing ? headline : t('stopped')}</Text>
            {sharing && detail ? <Text style={[styles.statusSub, { color: tone.fg }]}>{detail}</Text> : null}
            {sharing && status.accuracy !== null && health === 'OK' ? <Text style={[styles.statusSub, { color: tone.fg }]}>{t('accuracy', { x: Math.round(status.accuracy) })}</Text> : null}
          </View>
          {!sharing && <Button label={t('shareHere')} onPress={shareHere} loading={busy} style={{ minHeight: 64 }} />}
          {sharing && <Text style={styles.note}>{t('keepOpen')}</Text>}
          <Button label={t('endTrip')} variant='danger' onPress={confirmEnd} loading={busy} style={{ marginTop: 12 }} />
        </>
      )}

      {phase === 'ENDED' && (
        <View style={[styles.status, { backgroundColor: toneOf.info.bg }]}>
          <Text style={[styles.statusHead, { color: toneOf.info.fg }]}>{t('tripEnded')}</Text>
          <Text style={[styles.statusSub, { color: toneOf.info.fg }]}>{t('tripEndedBody')}</Text>
        </View>
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  route: { fontSize: 22, fontWeight: '800', color: color.dark },
  meta: { fontSize: 14, color: color.muted, marginTop: 2 },
  time: { fontSize: 36, fontWeight: '800', color: color.red },
  note: { color: color.muted, textAlign: 'center', lineHeight: 20 },
  status: { borderRadius: radius, padding: 22, alignItems: 'center' },
  statusHead: { fontSize: 26, fontWeight: '800', textAlign: 'center' },
  statusSub: { fontSize: 16, fontWeight: '600', marginTop: 8, textAlign: 'center' },
})
