import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, AppState, Linking, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { endTrip, startTrip, type CheckinTrip } from '../api'
import { Icon, type IconName } from '../icons'
import type { T } from '../i18n'
import {
  EMPTY_STATUS, addisClock, agoText, durationText, minutesText, minutesUntil, percent, secondsAgo, sharingHealth, speedKmh, tripPhase,
  type Problem, type SharingStatus,
} from '../logic/tripTracking'
import { getSession, getStatus, type Lang, type Session } from '../storage'
import { color, radius } from '../theme'
import { askForLocation, checkReadiness, isSharingTrip, startSharing, stopSharing, type Readiness } from '../tracking/controller'
import { AppHeader, Banner, Button, Card, Label, Pill, ProgressBar, PulseDot, Sheet, tones, type Tone } from '../ui'

function Metric({ label, value, first }: { label: string; value: string; first?: boolean }) {
  return (
    <View style={[styles.metric, !first && styles.metricDivider]}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  )
}

/** The big block on the live screen: one look for each state of sharing */
function Hero({ tone, eyebrow, pulse, title, sub, icon, children }: {
  tone: Tone
  eyebrow: string
  pulse?: boolean
  title: string
  sub?: string
  icon: IconName
  children?: React.ReactNode
}) {
  const c = tones[tone]
  return (
    <Card hero style={{ borderColor: tone === 'ok' || tone === 'neutral' ? color.line : c.line }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            {pulse ? <PulseDot tone={tone} size={10} /> : <View style={[styles.staticDot, { backgroundColor: c.dot }]} />}
            <Text style={[styles.eyebrow, { color: c.fg }]}>{eyebrow}</Text>
          </View>
          <Text style={styles.heroTitle}>{title}</Text>
          {sub ? <Text style={styles.heroSub}>{sub}</Text> : null}
        </View>
        <View style={[styles.heroIcon, { backgroundColor: c.bg }]}><Icon name={icon} size={26} color={c.fg} /></View>
      </View>
      {children}
    </Card>
  )
}

export default function TripScreen({ t, lang, setLang, trip: initial, token, onBack, onLoginNeeded, onChanged }: {
  t: T
  lang: Lang
  setLang: (l: Lang) => void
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
  const [readiness, setReadiness] = useState<Readiness | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [now, setNow] = useState(Date.now())
  const alive = useRef(true)

  const phase = tripPhase(trip)
  const label = `${trip.route.fromCity} → ${trip.route.toCity}`
  const busType = trip.bus.busType === 'LUXURY' ? t('busLuxury') : trip.bus.busType === 'MINIBUS' ? t('busMinibus') : t('busStandard')

  // The sending happens in the background task; this screen only looks at what it recorded.
  const look = useCallback(async () => {
    const [isRunning, s, st, ready] = await Promise.all([isSharingTrip(trip.id), getSession(), getStatus(), checkReadiness()])
    if (!alive.current) return
    setRunning(isRunning)
    setSession(s && s.tripId === trip.id ? s : null)
    setStatus(st)
    setReadiness(ready)
    setNow(Date.now())
  }, [trip.id])

  useEffect(() => {
    alive.current = true
    look()
    const timer = setInterval(look, 2000)
    // Coming back from the phone's settings: look again at once
    const sub = AppState.addEventListener('change', (state) => state === 'active' && look())
    return () => {
      alive.current = false
      clearInterval(timer)
      sub.remove()
    }
  }, [look])

  const update = (next: CheckinTrip) => {
    setTrip(next)
    onChanged(next)
  }

  /** Checks location is allowed and GPS is on. If not, tells the person what to do. */
  async function ready(): Promise<boolean> {
    const result = await askForLocation()
    setReadiness(result)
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

  async function end() {
    setConfirming(false)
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

  const sharing = !!(phase === 'LIVE' && running && session)
  const health = sharing && session ? sharingHealth(status, session.startedAt, now) : 'PROBLEM'
  const problemText: Record<Problem, string> = {
    NO_SIGNAL: t('retrying'), NOT_LIVE: t('tripNotLive'), LOGIN: t('loginAgain'), NOT_ALLOWED: t('notAllowed'), REJECTED: t('rejected'), GPS: t('gpsOff'),
  }
  const kmh = speedKmh(status.speed)

  const minutes = minutesUntil(trip.departureTime, now)
  const leaves = minutes >= 0 ? t('leavesIn', { x: minutesText(minutes) }) : t('dueAgo', { x: minutesText(-minutes) })
  const leavesTone: Tone = minutes < 0 ? 'bad' : minutes <= 60 ? 'warn' : 'neutral'
  const sold = percent(trip.soldSeats, trip.bus.totalSeats)
  const locationOk = readiness === 'OK'

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <AppHeader lang={lang} onLang={setLang} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 28, gap: 14 }}>
        {/* Which trip */}
        <View style={styles.banner}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View style={styles.busBox}><Icon name='directions-bus' size={19} color={color.goldSoft} /></View>
              <Text style={styles.bannerRoute} numberOfLines={2}>{label}</Text>
            </View>
            <View style={styles.plate}><Text style={styles.plateText}>{trip.bus.plateNumber}</Text></View>
          </View>
          <View style={styles.bannerFoot}>
            <Text style={styles.bannerMeta}>{busType} · {trip.bus.totalSeats} {t('seatsWord')}</Text>
            <Pill label={phase === 'LIVE' ? t('live') : phase === 'ENDED' ? t('ended') : t('notStarted')} tone={phase === 'LIVE' ? 'ok' : 'neutral'} dot={phase === 'LIVE'} />
          </View>
        </View>

        {message && <Banner tone='warn' icon='info-outline' text={message} />}

        {/* Before the trip */}
        {phase === 'NOT_STARTED' && (
          <>
            <Card style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <View>
                  <Label>{t('departure')}</Label>
                  <Text style={styles.bigTime}>{addisClock(trip.departureTime)}</Text>
                </View>
                <Pill label={leaves} tone={leavesTone} icon='schedule' />
              </View>
            </Card>

            <Card style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.cardTitle}>{t('seatCapacity')}</Text>
                <Pill label={t('percentSold', { x: sold })} />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.cardLine}>{t('soldOf', { x: trip.soldSeats, y: trip.bus.totalSeats })}</Text>
                <Text style={styles.cardLine}>{trip.boardedSeats} {t('boarded')}</Text>
              </View>
              <ProgressBar value={sold} tone='brand' />
            </Card>

            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.iconBox, { backgroundColor: locationOk ? color.emeraldBg : color.amberBg }]}>
                <Icon name={locationOk ? 'gps-fixed' : 'location-off'} size={20} color={locationOk ? color.emeraldDark : color.amber} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{locationOk ? t('locationReady') : t('locationNotReady')}</Text>
                <Text style={styles.cardLineSmall}>{t('startNote')}</Text>
              </View>
              {readiness !== null && <Pill label={locationOk ? t('ready') : t('actionNeeded')} tone={locationOk ? 'ok' : 'warn'} />}
            </Card>

            <Button label={t('startTrip')} icon='play-arrow' onPress={start} loading={busy} style={{ minHeight: 72 }} />
            <Text style={styles.note}>{t('startWindow')}</Text>
          </>
        )}

        {/* During the trip */}
        {phase === 'LIVE' && (
          <>
            {sharing && session && health === 'OK' && (
              <Hero tone='ok' pulse eyebrow={t('live')} title={t('sharing')} icon='location-on'>
                <View style={styles.metrics}>
                  <Metric first label={t('lastSentShort')} value={status.lastSentAt ? agoText(secondsAgo(status.lastSentAt, now)) : '-'} />
                  <Metric label={t('speed')} value={kmh === null ? '-' : `${kmh} ${t('kmh')}`} />
                  <Metric label={t('accuracyShort')} value={status.accuracy === null ? '-' : `~${Math.round(status.accuracy)} m`} />
                </View>
              </Hero>
            )}
            {sharing && session && health === 'STARTING' && <Hero tone='neutral' eyebrow={t('connecting')} title={t('starting')} icon='satellite' />}
            {sharing && session && health === 'STALE' && (
              <Hero tone='warn' pulse eyebrow={t('weakSignal')} title={t('noSignalFor', { x: agoText(secondsAgo(status.lastSentAt ?? session.startedAt, now)) })} icon='signal-cellular-off'>
                <View style={styles.heroFoot}>
                  <Text style={styles.cardLineSmall}>{status.lastSentAt ? t('lastSent', { x: agoText(secondsAgo(status.lastSentAt, now)) }) : ''}</Text>
                  <Pill label={t('retrying')} tone='warn' />
                </View>
              </Hero>
            )}
            {(!sharing || health === 'PROBLEM') && (
              <Hero tone='bad' eyebrow={t('actionNeeded')} title={sharing && status.problem ? problemText[status.problem] : t('stopped')} icon='location-off'>
                {!sharing && (
                  <View style={{ marginTop: 16 }}>
                    <Button label={t('resume')} icon='share-location' onPress={shareHere} loading={busy} />
                  </View>
                )}
              </Hero>
            )}

            {sharing && (
              <View style={styles.tip}>
                <View style={styles.tipIcon}><Icon name='lightbulb-outline' size={17} color={color.amber} /></View>
                <Text style={styles.tipText}>{t('keepOpen')}</Text>
              </View>
            )}

            <Button label={t('endTrip')} variant='danger' icon='cancel' onPress={() => setConfirming(true)} loading={busy} style={{ marginTop: 6 }} />
          </>
        )}

        {/* After the trip */}
        {phase === 'ENDED' && (
          <>
            <Hero tone='ok' eyebrow={t('ended')} title={t('tripEnded')} sub={t('tripEndedBody')} icon='check-circle' />
            <Card style={{ gap: 12 }}>
              <Text style={styles.cardTitle}>{t('summary')}</Text>
              <Row label={t('departure')} value={addisClock(trip.departureTime)} />
              {trip.startedAt ? <Row label={t('startedLabel')} value={addisClock(trip.startedAt)} /> : null}
              {trip.endedAt ? <Row label={t('endedLabel')} value={addisClock(trip.endedAt)} /> : null}
              {durationText(trip.startedAt, trip.endedAt) ? <Row label={t('duration')} value={durationText(trip.startedAt, trip.endedAt)} /> : null}
              <Row label={t('plate')} value={trip.bus.plateNumber} />
            </Card>
            <Button label={t('back')} onPress={onBack} />
          </>
        )}
      </ScrollView>

      <Sheet visible={confirming} onClose={() => setConfirming(false)}>
        <View style={{ alignItems: 'center', gap: 12 }}>
          <View style={styles.sheetIcon}><Icon name='warning' size={30} color={color.red} /></View>
          <Text style={styles.sheetTitle}>{t('endTitle')}</Text>
          <Pill label={label} icon='directions-bus' />
          <View style={styles.callout}>
            <Icon name='info-outline' size={20} color={color.red} />
            <Text style={styles.calloutText}>{t('endBody')}</Text>
          </View>
          <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 6 }}>
            <Button label={t('yesEnd')} icon='stop-circle' onPress={end} />
            <Button label={t('cancel')} variant='outline' onPress={() => setConfirming(false)} />
          </View>
        </View>
      </Sheet>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: { backgroundColor: color.header, borderRadius: radius.card, padding: 16, gap: 12 },
  busBox: { width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  bannerRoute: { color: '#fff', fontSize: 17, fontWeight: '800', flex: 1, letterSpacing: -0.2 },
  plate: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  plateText: { color: color.goldSoft, fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  bannerFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 10 },
  bannerMeta: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '500' },
  bigTime: { fontSize: 38, fontWeight: '800', color: color.red, letterSpacing: -1, marginTop: 4 },
  cardTitle: { fontSize: 15.5, fontWeight: '800', color: color.ink },
  cardLine: { fontSize: 13.5, color: color.slate, fontWeight: '600' },
  cardLineSmall: { fontSize: 12.5, color: color.slate, marginTop: 2 },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  note: { color: color.slate, textAlign: 'center', fontSize: 12.5, lineHeight: 18, paddingHorizontal: 12 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 0.9, textTransform: 'uppercase' },
  staticDot: { width: 9, height: 9, borderRadius: 5 },
  heroTitle: { fontSize: 26, fontWeight: '800', color: color.ink, letterSpacing: -0.4, lineHeight: 31 },
  heroSub: { fontSize: 14, color: color.slate, marginTop: 4, fontWeight: '500' },
  heroIcon: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  heroFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: color.amberLine },
  metrics: { flexDirection: 'row', marginTop: 22, paddingTop: 18, borderTopWidth: 1, borderTopColor: color.fill },
  metric: { flex: 1, paddingLeft: 10 },
  metricDivider: { borderLeftWidth: 1, borderLeftColor: color.fill },
  metricLabel: { fontSize: 11, color: color.slate, fontWeight: '600', marginBottom: 4 },
  metricValue: { fontSize: 16, fontWeight: '800', color: color.ink, letterSpacing: -0.2 },
  tip: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', backgroundColor: color.fill, borderRadius: radius.card, padding: 14 },
  tipIcon: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  tipText: { flex: 1, fontSize: 13, lineHeight: 19, color: color.slate, fontWeight: '500' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { fontSize: 14, color: color.slate, fontWeight: '500' },
  rowValue: { fontSize: 14.5, color: color.ink, fontWeight: '700' },
  sheetIcon: { width: 58, height: 58, borderRadius: 16, backgroundColor: color.redTint, borderWidth: 1, borderColor: color.roseLine, alignItems: 'center', justifyContent: 'center' },
  sheetTitle: { fontSize: 22, fontWeight: '800', color: color.ink, textAlign: 'center', letterSpacing: -0.3 },
  callout: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', alignSelf: 'stretch', backgroundColor: color.redTint, borderWidth: 1, borderColor: color.roseLine, borderRadius: radius.card, padding: 14 },
  calloutText: { flex: 1, fontSize: 14, lineHeight: 20, color: color.ink, fontWeight: '500' },
})
