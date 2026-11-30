import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { listTrips, type AppUser, type CheckinTrip } from '../api'
import type { T } from '../i18n'
import { addisClock, addisDate, shiftDate, tripPhase } from '../logic/tripTracking'
import { getSession, type Session } from '../storage'
import { color, radius } from '../theme'
import { Banner, Button, Card, Chip } from '../ui'

export default function TripsScreen({ t, user, token, onOpen, onSettings, onLoginNeeded }: {
  t: T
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

  const label = date === today ? t('today') : date === shiftDate(today, -1) ? t('yesterday') : date === shiftDate(today, 1) ? t('tomorrow') : date

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.company}>{user.staff?.companyName}</Text>
          <Text style={styles.sub}>{user.name}</Text>
        </View>
        <Pressable onPress={onSettings} style={styles.settingsBtn}><Text style={{ color: '#fff', fontWeight: '700' }}>{t('settings')}</Text></Pressable>
      </View>

      <View style={styles.dateRow}>
        <Pressable onPress={() => setDate(shiftDate(date, -1))} style={styles.arrow}><Text style={styles.arrowText}>‹</Text></Pressable>
        <Text style={styles.dateLabel}>{label}</Text>
        <Pressable onPress={() => setDate(shiftDate(date, 1))} style={styles.arrow}><Text style={styles.arrowText}>›</Text></Pressable>
      </View>

      {session && <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}><Banner tone='ok' text={t('sharingBanner', { x: session.label })} /></View>}
      {failed && (
        <View style={{ paddingHorizontal: 16, gap: 8 }}>
          <Banner tone='warn' text={t('noConnection')} />
          <Button label={t('retry')} variant='outline' onPress={load} />
        </View>
      )}

      <FlatList
        data={trips ?? []}
        keyExtractor={(trip) => trip.id}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} colors={[color.red]} />}
        ListEmptyComponent={trips === null || failed ? undefined : <Text style={styles.empty}>{t('noTrips')}</Text>}
        renderItem={({ item }) => {
          const phase = tripPhase(item)
          return (
            <Pressable onPress={() => onOpen(item)} android_ripple={{ color: '#00000012' }} style={{ borderRadius: radius }}>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.route}>{item.route.fromCity} → {item.route.toCity}</Text>
                    <Text style={styles.meta}>{item.bus.plateNumber}</Text>
                  </View>
                  <Text style={styles.time}>{addisClock(item.departureTime)}</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                  <Text style={styles.meta}>{item.soldSeats} {t('seatsSold')} · {item.boardedSeats} {t('boarded')}</Text>
                  <Chip label={phase === 'LIVE' ? t('live') : phase === 'ENDED' ? t('ended') : t('notStarted')} tone={phase === 'LIVE' ? 'ok' : 'info'} />
                </View>
              </Card>
            </Pressable>
          )
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  header: { backgroundColor: color.dark, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center' },
  company: { color: '#fff', fontSize: 18, fontWeight: '800' },
  sub: { color: color.gold, fontSize: 13, fontWeight: '600', marginTop: 2 },
  settingsBtn: { paddingHorizontal: 12, paddingVertical: 10 },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 8 },
  arrow: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 32, color: color.red, fontWeight: '700' },
  dateLabel: { fontSize: 20, fontWeight: '800', color: color.dark },
  empty: { textAlign: 'center', color: color.muted, marginTop: 40, fontSize: 16 },
  route: { fontSize: 18, fontWeight: '800', color: color.dark },
  meta: { fontSize: 14, color: color.muted, marginTop: 2 },
  time: { fontSize: 30, fontWeight: '800', color: color.red },
})
