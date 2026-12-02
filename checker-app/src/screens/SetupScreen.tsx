import { useCallback, useEffect, useState } from 'react'
import { AppState, Linking, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from '../icons'
import type { T } from '../i18n'
import type { Lang } from '../storage'
import { color } from '../theme'
import { askForLocation, readPermissions } from '../tracking/controller'
import { AppHeader, Button, Card, Label, Pill, ProgressBar, PulseDot } from '../ui'

function Step({ done, title, help, children }: { done: boolean; title: string; help: string; children?: React.ReactNode }) {
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={[styles.tick, { backgroundColor: done ? color.emeraldBg : color.amberBg }]}>
          <Icon name={done ? 'check' : 'warning'} size={18} color={done ? color.emeraldDark : color.amber} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.stepTitle}>{title}</Text>
          <View style={{ marginTop: 6 }}><Text style={styles.help}>{help}</Text></View>
        </View>
      </View>
      {children && <View style={{ marginTop: 14, gap: 8 }}>{children}</View>}
    </Card>
  )
}

export default function SetupScreen({ t, lang, setLang, onReady }: { t: T; lang: Lang; setLang: (l: Lang) => void; onReady: () => void }) {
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

  const count = [location, notifications, battery].filter(Boolean).length
  const all = count === 3

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <AppHeader lang={lang} onLang={setLang} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 28, gap: 14 }}>
        <View style={{ gap: 6, paddingTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <PulseDot tone='bad' size={8} />
            <Text style={styles.eyebrow}>{t('setupEyebrow')}</Text>
          </View>
          <Text style={styles.title}>{t('setupTitle')}</Text>
          <Text style={styles.lead}>{t('setupLead')}</Text>
        </View>

        <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <View style={[styles.iconBox, { backgroundColor: color.emeraldBg }]}><Icon name='security' size={22} color={color.emeraldDark} /></View>
            <View style={{ flex: 1 }}>
              <Label>{t('readiness')}</Label>
              <Text style={styles.progressText}>{t('setupProgress', { x: count })}</Text>
            </View>
          </View>
          <View style={{ width: 84 }}><ProgressBar value={(count / 3) * 100} /></View>
        </Card>

        <Step done={location} title={t('setupLocation')} help={t('setupLocationHelp')}>
          {location ? <Pill label={t('ready')} tone='ok' icon='done-all' /> : <Pill label={t('actionNeeded')} tone='warn' />}
          {!location && <Button label={t('setupLocationBtn')} variant='dark' icon='my-location' onPress={allow} />}
          {!location && <Button label={t('setupOpenSettings')} variant='subtle' icon='settings' onPress={() => Linking.openSettings()} />}
        </Step>

        <Step done={notifications} title={t('setupNotifications')} help={t('setupNotificationsHelp')}>
          {notifications ? <Pill label={t('ready')} tone='ok' icon='done-all' /> : <Pill label={t('actionNeeded')} tone='warn' />}
          {!notifications && <Button label={t('setupOpenSettings')} variant='dark' icon='settings' onPress={() => Linking.openSettings()} />}
          {!notifications && <Button label={t('done')} variant='subtle' icon='check-circle' onPress={() => setNotifications(true)} />}
        </Step>

        <Step done={battery} title={t('setupBattery')} help={t('setupBatteryHelp')}>
          {battery ? <Pill label={t('ready')} tone='ok' icon='done-all' /> : <Pill label={t('actionNeeded')} tone='warn' />}
          {!battery && <Button label={t('setupOpenSettings')} variant='dark' icon='settings' onPress={() => Linking.openSettings()} />}
          {!battery && <Button label={t('done')} variant='subtle' icon='check-circle' onPress={() => setBattery(true)} />}
        </Step>

        <View style={{ gap: 8, paddingTop: 6 }}>
          <Button label={t('imReady')} onPress={onReady} disabled={!all} />
          <Text style={[styles.note, all && { color: color.emeraldDark, fontWeight: '700' }]}>{all ? t('setupReadyNote') : t('setupWaitNote')}</Text>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 0.9, color: color.red, textTransform: 'uppercase' },
  title: { fontSize: 24, fontWeight: '800', color: color.ink, letterSpacing: -0.3 },
  lead: { fontSize: 14, lineHeight: 21, color: color.slate },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  progressText: { fontSize: 17, fontWeight: '800', color: color.ink, marginTop: 2 },
  tick: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  stepTitle: { fontSize: 16, fontWeight: '800', color: color.ink, lineHeight: 21 },
  help: { fontSize: 13.5, lineHeight: 20, color: color.slate },
  note: { textAlign: 'center', fontSize: 12.5, color: color.slate },
})
