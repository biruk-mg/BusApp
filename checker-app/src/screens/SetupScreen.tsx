import { useCallback, useEffect, useState } from 'react'
import { AppState, Linking, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { T } from '../i18n'
import { color } from '../theme'
import { askForLocation, readPermissions } from '../tracking/controller'
import { Button, Card } from '../ui'

function Step({ done, title, help, children }: { done: boolean; title: string; help: string; children?: React.ReactNode }) {
  return (
    <Card style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={[styles.tick, done && { backgroundColor: color.green, borderColor: color.green }]}>
          <Text style={{ color: done ? '#fff' : 'transparent', fontWeight: '800' }}>✓</Text>
        </View>
        <Text style={{ flex: 1, fontSize: 17, fontWeight: '700', color: color.dark }}>{title}</Text>
      </View>
      <Text style={{ marginTop: 8, color: color.muted, lineHeight: 20 }}>{help}</Text>
      {children && <View style={{ marginTop: 12, gap: 8 }}>{children}</View>}
    </Card>
  )
}

export default function SetupScreen({ t, onReady }: { t: T; onReady: () => void }) {
  const insets = useSafeAreaInsets()
  const [location, setLocation] = useState(false)
  const [notifications, setNotifications] = useState(false)
  const [battery, setBattery] = useState(false)

  const refresh = useCallback(async () => {
    const p = await readPermissions()
    setLocation(p.foreground && p.background)
  }, [])

  // Coming back from the phone's settings: look again
  useEffect(() => {
    refresh()
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh())
    return () => sub.remove()
  }, [refresh])

  async function allow() {
    const result = await askForLocation()
    await refresh()
    // The phone does not ask twice. If it still is not "all the time", the settings are the only way.
    if (result === 'FOREGROUND_DENIED' || result === 'BACKGROUND_DENIED') Linking.openSettings()
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.bg }} contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }}>
      <Text style={styles.title}>{t('setupTitle')}</Text>
      <Text style={{ color: color.muted, marginBottom: 16, lineHeight: 21 }}>{t('setupLead')}</Text>

      <Step done={location} title={t('setupLocation')} help={t('setupLocationHelp')}>
        {!location && <Button label={t('setupLocationBtn')} onPress={allow} />}
        {!location && <Button label={t('setupOpenSettings')} variant='outline' onPress={() => Linking.openSettings()} />}
      </Step>

      <Step done={notifications} title={t('setupNotifications')} help={t('setupNotificationsHelp')}>
        {!notifications && <Button label={t('done')} variant='outline' onPress={() => setNotifications(true)} />}
        {!notifications && <Button label={t('setupOpenSettings')} variant='outline' onPress={() => Linking.openSettings()} />}
      </Step>

      <Step done={battery} title={t('setupBattery')} help={t('setupBatteryHelp')}>
        {!battery && <Button label={t('done')} variant='outline' onPress={() => setBattery(true)} />}
        {!battery && <Button label={t('setupOpenSettings')} variant='outline' onPress={() => Linking.openSettings()} />}
      </Step>

      <Button label={t('imReady')} onPress={onReady} disabled={!(location && notifications && battery)} style={{ marginTop: 8 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: color.dark, marginBottom: 6 },
  tick: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
})
