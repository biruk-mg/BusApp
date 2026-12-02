import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { listTrips, type AppUser, type CheckinTrip } from '../api'
import { Icon } from '../icons'
import type { T } from '../i18n'
import { addisClock, addisDate, formatDate, percent, shiftDate, tripPhase } from '../logic/tripTracking'
import { getSession, type Lang, type Session } from '../storage'
import { color, radius } from '../theme'
import { AppHeader, Banner, Button, Card, Pill, PulseDot } from '../ui'

export default function TripsScreen({ t, lang, setLang, user, token, onOpen, onSettings, onLoginNeeded }: {
  t: T
  lang: Lang
  setLang: (l: Lang) => void
  user: AppUser
  token: string
  onOpen: (trip: CheckinTrip) => void
  onSettings: () => void
  onLoginNeeded: () => void
}) {
  const insets = useSafeAreaInsets()
  const today = addisDate(Date.now())
  const [date, setDate] = useState(today)
  const [trips, setTrips] = useState<CheckinTrip[] | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [failed, setFailed] = useState(false)
  const [session, setSession] = useState<Session | null>(null)

  const load = useCallback(async () => {
    const result = await listTrips(token, date)
    if (!result.ok) {
      if (result.status === 401) return onLoginNeeded()
      setFailed(true)
      return
    }
    setFailed(false)
    setTrips(result.data.trips)
    setSession(await getSession())
  }, [token, date, onLoginNeeded])

  useEffect(() => {
    setTrips(null)
    load()
  }, [load])

  async function pull() {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  const sharingTrip = session ? trips?.find((trip) => trip.id === session.tripId) : undefined
  const dateName = date === today ? t('today') : date === shiftDate(today, -1) ? t('yesterday') : date === shiftDate(today, 1) ? t('tomorrow') : null
  const quick = [
    { label: t('yesterday'), value: shiftDate(today, -1) },
    { label: t('today'), value: today },
    { label: t('tomorrow'), value: shiftDate(today, 1) },
  ]

  const Top = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      {session && (
        <Banner tone='ok' icon='gps-fixed' text={t('sharingBanner', { x: session.label })} actionLabel={sharingTrip ? t('openTrip') : undefined} onAction={sharingTrip ? () => onOpen(sharingTrip) : undefined} />
      )}
      {failed && <Banner tone='warn' icon='wifi-off' text={t('noConnection')} actionLabel={t('retry')} onAction={load} />}

      <Card style={{ padding: 10, gap: 10 }}>
        <View style={styles.dateRow}>
          <Pressable accessibilityLabel='Previous day' onPress={() => setDate(shiftDate(date, -1))} style={styles.arrow}><Icon name='chevron-left' size={26} color={color.slate} /></Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.dateTitle}>{dateName ?? formatDate(date, lang)}</Text>
            <Text style={styles.dateSub}>{formatDate(date, lang)}</Text>
          </View>
          <Pressable accessibilityLabel='Next day' onPress={() => setDate(shiftDate(date, 1))} style={styles.arrow}><Icon name='chevron-right' size={26} color={color.slate} /></Pressable>
        </View>
        <View style={styles.segment}>
          {quick.map((q) => (
            <Pressable key={q.value} onPress={() => setDate(q.value)} style={[styles.segmentItem, date === q.value && styles.segmentOn]}>
              <Text style={[styles.segmentText, date === q.value && { color: color.ink, fontWeight: '800' }]}>{q.label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 }}>
        <Text style={styles.sectionTitle}>{t('tripsCount')}</Text>
        {trips && <View style={styles.count}><Text style={styles.countText}>{trips.length}</Text></View>}
      </View>
    </View>
  )

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <AppHeader lang={lang} onLang={setLang} onSettings={onSettings} />
      <View style={styles.who}>
        <Text style={styles.whoCompany}>{user.staff?.companyName}</Text>
        <Text style={styles.whoName}>{user.name}</Text>
      </View>
      <FlatList
        data={trips ?? []}
        keyExtractor={(trip) => trip.id}
        ListHeaderComponent={Top}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 14 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} colors={[color.red]} />}
        ListEmptyComponent={
          trips === null || failed ? undefined : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><Icon name='event-busy' size={24} color={color.slateLight} /></View>
              <Text style={styles.emptyTitle}>{t('noTrips')}</Text>
              <Text style={styles.emptyHint}>{t('refresh')}</Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const phase = tripPhase(item)
          const ended = phase === 'ENDED'
          const sold = percent(item.soldSeats, item.bus.totalSeats)
          return (
            <Pressable onPress={() => onOpen(item)} android_ripple={{ color: '#00000010' }} style={{ borderRadius: radius.card, opacity: ended ? 0.78 : 1 }}>
              <Card style={{ gap: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, gap: 8, paddingRight: 10 }}>
                    {phase === 'LIVE' ? (
                      <View style={styles.live}>
                        <PulseDot size={8} />
                        <Text style={styles.liveText}>{t('live')}</Text>
                      </View>
                    ) : (
                      <Pill label={ended ? t('ended') : t('notStarted')} tone='neutral' />
                    )}
                    <Pill label={item.bus.plateNumber} icon='directions-bus' />
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.timeLabel}>{t('departure')}</Text>
                    <Text style={[styles.time, ended && { color: color.slate }]}>{addisClock(item.departureTime)}</Text>
                  </View>
                </View>

                <Text style={styles.route}>{item.route.fromCity} <Text style={{ color: color.slateLight, fontWeight: '400' }}>→</Text> {item.route.toCity}</Text>

                <View style={styles.metric}>
                  <Icon name='group' size={20} color={phase === 'LIVE' ? color.red : color.slateLight} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.metricMain}>{item.soldSeats} {t('seatsSold')} · {item.boardedSeats} {t('boarded')}</Text>
                    <Text style={styles.metricSub}>{t('notBoarded', { x: Math.max(0, item.soldSeats - item.boardedSeats) })}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.metricPct}>{sold}%</Text>
                    <Text style={styles.metricSub}>{t('seatsSold')}</Text>
                  </View>
                </View>

                {!ended && <Button label={t('openTrip')} variant={phase === 'LIVE' ? 'primary' : 'subtle'} onPress={() => onOpen(item)} />}
              </Card>
            </Pressable>
          )
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  who: { backgroundColor: color.header, paddingHorizontal: 16, paddingBottom: 14, marginTop: -1 },
  whoCompany: { color: '#fff', fontSize: 18, fontWeight: '800' },
  whoName: { color: color.goldSoft, fontSize: 13, fontWeight: '600', marginTop: 2 },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 52, height: 48, alignItems: 'center', justifyContent: 'center' },
  dateTitle: { fontSize: 17, fontWeight: '800', color: color.ink },
  dateSub: { fontSize: 12.5, color: color.slateLight, marginTop: 2, fontWeight: '500' },
  segment: { flexDirection: 'row', backgroundColor: color.fillSoft, borderRadius: 12, padding: 4, gap: 4 },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: '#fff', borderWidth: 1, borderColor: color.line },
  segmentText: { fontSize: 13, color: color.slate, fontWeight: '500' },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: color.ink },
  count: { backgroundColor: color.line, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 },
  countText: { fontSize: 12, fontWeight: '800', color: color.slate },
  live: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 999, borderWidth: 1, borderColor: color.emeraldLine, backgroundColor: color.emeraldBg, paddingHorizontal: 11, paddingVertical: 5 },
  liveText: { fontSize: 12, fontWeight: '800', color: color.emeraldDark, letterSpacing: 0.4 },
  timeLabel: { fontSize: 10, fontWeight: '700', color: color.slateLight, letterSpacing: 0.8, textTransform: 'uppercase' },
  time: { fontSize: 30, fontWeight: '800', color: color.red, letterSpacing: -0.5 },
  route: { fontSize: 19, fontWeight: '800', color: color.ink, letterSpacing: -0.2 },
  metric: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.fillSoft, borderWidth: 1, borderColor: color.fill, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11 },
  metricMain: { fontSize: 13.5, fontWeight: '700', color: color.ink },
  metricSub: { fontSize: 11.5, color: color.slateLight, marginTop: 1 },
  metricPct: { fontSize: 15, fontWeight: '800', color: color.ink },
  empty: { alignItems: 'center', gap: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.line, borderRadius: radius.card, backgroundColor: '#fff', paddingVertical: 32, paddingHorizontal: 20 },
  emptyIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.fillSoft, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: color.ink },
  emptyHint: { fontSize: 12.5, color: color.slateLight },
})
