import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { AppUser } from '../api'
import { Icon } from '../icons'
import type { T } from '../i18n'
import { initials } from '../logic/tripTracking'
import type { Lang } from '../storage'
import { color } from '../theme'
import { AppHeader, Button, Card, Label } from '../ui'

export default function SettingsScreen({ t, lang, setLang, user, version, sharing, onSetup, onLogout, onBack }: {
  t: T
  lang: Lang
  setLang: (l: Lang) => void
  user: AppUser
  version: string
  sharing: boolean
  onSetup: () => void
  onLogout: () => void
  onBack: () => void
}) {
  const insets = useSafeAreaInsets()

  function logout() {
    if (!sharing) return onLogout()
    Alert.alert(t('logout'), t('logoutWhileSharing'), [{ text: t('cancel'), style: 'cancel' }, { text: t('logout'), style: 'destructive', onPress: onLogout }])
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <AppHeader lang={lang} onLang={setLang} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 28, gap: 18 }}>
        <Text style={styles.title}>{t('settings')}</Text>

        <View style={{ gap: 10 }}>
          <Label>{t('language')}</Label>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {(['en', 'am'] as const).map((l) => {
              const on = lang === l
              return (
                <Pressable key={l} onPress={() => setLang(l)} style={[styles.lang, on && styles.langOn]}>
                  {on && <Icon name='check' size={18} color={color.emerald} />}
                  <Text style={[styles.langText, on && { color: '#fff' }]}>{l === 'en' ? 'English' : 'አማርኛ'}</Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Label>{t('officer')}</Label>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials(user.name)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>{user.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
                <Icon name='badge' size={15} color={color.red} />
                <Text style={styles.meta}>{user.staff?.role === 'MANAGER' ? t('roleManager') : t('roleChecker')}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                <View style={styles.statusDot} />
                <Text style={styles.company} numberOfLines={1}>{user.staff?.companyName}</Text>
              </View>
            </View>
          </Card>
        </View>

        <Pressable onPress={onSetup} style={({ pressed }) => [styles.setup, pressed && { backgroundColor: color.fillSoft }]}>
          <View style={styles.setupIcon}><Icon name='phonelink-setup' size={22} color={color.red} /></View>
          <Text style={styles.setupText}>{t('phoneSetup')}</Text>
          <Icon name='chevron-right' size={24} color={color.slateLight} />
        </Pressable>

        <Button label={t('logout')} variant='danger' icon='logout' onPress={logout} />

        <View style={{ alignItems: 'center', gap: 6, paddingTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name='directions-bus' size={16} color={color.red} />
            <Text style={styles.footName}>MugoBus Checker</Text>
            <View style={styles.version}><Text style={styles.versionText}>{t('version')} {version}</Text></View>
          </View>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: color.ink, letterSpacing: -0.4 },
  lang: { flex: 1, minHeight: 56, borderRadius: 16, borderWidth: 1, borderColor: color.line, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  langOn: { backgroundColor: color.ink, borderColor: color.ink },
  langText: { fontSize: 15, fontWeight: '700', color: color.ink },
  avatar: { width: 56, height: 56, borderRadius: 16, backgroundColor: color.redTint, borderWidth: 1, borderColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '800', color: color.red },
  name: { fontSize: 17, fontWeight: '800', color: color.ink },
  meta: { fontSize: 13.5, color: color.slate, fontWeight: '500' },
  company: { fontSize: 13, color: color.slate, fontWeight: '600', flex: 1 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.emerald },
  setup: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: color.line, padding: 16 },
  setupIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: color.redTint, alignItems: 'center', justifyContent: 'center' },
  setupText: { flex: 1, fontSize: 15.5, fontWeight: '800', color: color.ink },
  footName: { fontSize: 13, fontWeight: '800', color: color.ink },
  version: { backgroundColor: color.fill, borderWidth: 1, borderColor: color.line, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  versionText: { fontSize: 11, fontWeight: '700', color: color.slate },
})
