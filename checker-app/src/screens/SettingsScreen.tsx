import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { AppUser } from '../api'
import type { T } from '../i18n'
import type { Lang } from '../storage'
import { color } from '../theme'
import { Button, Card } from '../ui'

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
    <ScrollView style={{ flex: 1, backgroundColor: color.bg }} contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 14 }}>
      <Button label={`‹ ${t('back')}`} variant='outline' onPress={onBack} style={{ alignSelf: 'flex-start', minHeight: 44 }} />
      <Text style={styles.title}>{t('settings')}</Text>

      <Card>
        <Text style={styles.label}>{t('language')}</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          {(['en', 'am'] as const).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} style={[styles.lang, lang === l && styles.langOn]}>
              <Text style={[styles.langText, lang === l && { color: '#fff' }]}>{l === 'en' ? 'English' : 'አማርኛ'}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card>
        <Text style={styles.label}>{t('loggedInAs')}</Text>
        <Text style={styles.value}>{user.name}</Text>
        <Text style={styles.meta}>{user.staff?.role} · {user.staff?.companyName}</Text>
      </Card>

      <Button label={t('phoneSetup')} variant='outline' onPress={onSetup} />
      <Button label={t('logout')} variant='danger' onPress={logout} />
      <Text style={[styles.meta, { textAlign: 'center' }]}>{t('version')} {version}</Text>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: color.dark },
  label: { fontSize: 13, fontWeight: '700', color: color.muted },
  value: { fontSize: 18, fontWeight: '700', color: color.dark, marginTop: 4 },
  meta: { fontSize: 14, color: color.muted, marginTop: 2 },
  lang: { flex: 1, minHeight: 52, borderRadius: 12, borderWidth: 1.5, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  langOn: { backgroundColor: color.red, borderColor: color.red },
  langText: { fontSize: 16, fontWeight: '700', color: color.dark },
})
