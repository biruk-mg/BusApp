import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { login, whyNotAllowed, type AppUser } from '../api'
import { API_READY } from '../config'
import { Icon } from '../icons'
import type { T } from '../i18n'
import type { Lang } from '../storage'
import { color, radius, touch } from '../theme'
import { Banner, Button } from '../ui'

export default function LoginScreen({ t, lang, setLang, onLoggedIn }: {
  t: T
  lang: Lang
  setLang: (l: Lang) => void
  onLoggedIn: (token: string, user: AppUser) => void
}) {
  const insets = useSafeAreaInsets()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [focus, setFocus] = useState<'phone' | 'password' | null>(null)
  const [loading, setLoading] = useState(false)
  const [slow, setSlow] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The free server can sleep. After a few seconds say so, instead of looking broken.
  useEffect(() => {
    if (!loading) return setSlow(false)
    const timer = setTimeout(() => setSlow(true), 6000)
    return () => clearTimeout(timer)
  }, [loading])

  async function submit() {
    if (!phone.trim() || !password) return
    setLoading(true)
    setError(null)
    const result = await login(phone, password)
    setLoading(false)
    if (!result.ok) {
      setError(result.status === 401 || result.status === 400 ? t('wrongCreds') : result.status === 429 ? result.message : t('noConnection'))
      return
    }
    const blocked = whyNotAllowed(result.data.user)
    if (blocked) {
      setError(blocked === 'NOT_STAFF' ? t('notStaff') : blocked === 'SUSPENDED' ? t('suspended') : t('changePassword'))
      return
    }
    onLoggedIn(result.data.token, result.data.user)
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.navy }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps='handled'>
        <View style={styles.topRow}>
          <View style={styles.badge}>
            <Icon name='verified-user' size={13} color={color.gold} />
            <Text style={styles.badgeText}>{t('staffLogin')}</Text>
          </View>
          <View style={styles.segment}>
            {(['en', 'am'] as const).map((l) => (
              <Pressable key={l} onPress={() => setLang(l)} style={[styles.segmentItem, lang === l && { backgroundColor: color.red }]}>
                <Text style={{ color: lang === l ? '#fff' : color.navyMuted, fontWeight: lang === l ? '800' : '500', fontSize: 12 }}>{l === 'en' ? 'EN' : 'አማ'}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.brandBlock}>
          <View style={styles.logo}><Icon name='directions-bus' size={28} color={color.gold} /></View>
          <Text style={styles.brand}>MugoBus <Text style={{ color: color.gold }}>Checker</Text></Text>
          <Text style={styles.subtitle}>{t('loginSubtitle')}</Text>
        </View>

        {!API_READY && <View style={{ marginBottom: 14 }}><Banner tone='bad' icon='error-outline' text={t('notConfigured')} /></View>}

        <View style={styles.card}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>{t('phone')}</Text>
            <Icon name='call' size={15} color={color.navyDim} />
          </View>
          <View style={[styles.field, focus === 'phone' && styles.fieldFocus]}>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              onFocus={() => setFocus('phone')}
              onBlur={() => setFocus(null)}
              keyboardType='phone-pad'
              autoComplete='tel'
              placeholder='09...'
              placeholderTextColor={color.navyDim}
              style={styles.input}
            />
          </View>

          <View style={[styles.labelRow, { marginTop: 16 }]}>
            <Text style={styles.label}>{t('password')}</Text>
            <Icon name='key' size={15} color={color.navyDim} />
          </View>
          <View style={[styles.field, focus === 'password' && styles.fieldFocus]}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              onFocus={() => setFocus('password')}
              onBlur={() => setFocus(null)}
              secureTextEntry={!visible}
              autoCapitalize='none'
              autoCorrect={false}
              placeholder='••••••••'
              placeholderTextColor={color.navyDim}
              style={styles.input}
            />
            <Pressable accessibilityLabel={visible ? t('hide') : t('show')} onPress={() => setVisible((v) => !v)} style={styles.eye}>
              <Icon name={visible ? 'visibility-off' : 'visibility'} size={20} color={color.navyMuted} />
            </Pressable>
          </View>

          {error && <View style={{ marginTop: 16 }}><Banner tone='bad' icon='error-outline' text={error} /></View>}
          {slow && <View style={{ marginTop: 16 }}><Banner tone='warn' icon='sync' text={t('waking')} /></View>}

          <Button label={loading ? t('loggingIn') : t('login')} onPress={submit} loading={loading} disabled={!API_READY || !phone.trim() || !password} style={{ marginTop: 22 }} />
        </View>

        <Text style={styles.footer}>MugoBus · Ethiopia</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1, borderColor: color.navyLine, backgroundColor: 'rgba(255,255,255,0.04)', paddingHorizontal: 10, paddingVertical: 6 },
  badgeText: { color: color.navyMuted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  segment: { flexDirection: 'row', borderRadius: 999, borderWidth: 1, borderColor: color.navyLine, backgroundColor: 'rgba(255,255,255,0.06)', padding: 2 },
  segmentItem: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  brandBlock: { alignItems: 'center', marginTop: 32, marginBottom: 28 },
  logo: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.06)', marginBottom: 14 },
  brand: { color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { color: color.navyMuted, fontSize: 12.5, marginTop: 6, fontWeight: '500' },
  card: { backgroundColor: color.navyCard, borderRadius: 22, borderWidth: 1, borderColor: color.navyLine, padding: 20 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, paddingHorizontal: 2 },
  label: { color: color.navyMuted, fontSize: 12.5, fontWeight: '600' },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: touch, borderRadius: radius.button, borderWidth: 1, borderColor: color.navyLine, backgroundColor: color.navy },
  fieldFocus: { borderColor: color.red },
  input: { flex: 1, minWidth: 0, minHeight: touch - 2, paddingHorizontal: 14, fontSize: 16, color: '#fff' },
  eye: { width: 48, minHeight: touch - 2, alignItems: 'center', justifyContent: 'center' },
  footer: { color: color.navyDim, textAlign: 'center', fontSize: 11, fontWeight: '600', letterSpacing: 0.8, marginTop: 28, textTransform: 'uppercase' },
})
