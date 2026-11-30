import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { login, whyNotAllowed, type AppUser } from '../api'
import { API_READY } from '../config'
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
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.dark }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps='handled'>
        <View style={styles.langRow}>
          {(['en', 'am'] as const).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} style={[styles.lang, lang === l && styles.langOn]}>
              <Text style={[styles.langText, lang === l && { color: color.dark }]}>{l === 'en' ? 'EN' : 'አማ'}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ marginTop: 40, marginBottom: 32 }}>
          <Text style={styles.brand}>MugoBus</Text>
          <Text style={styles.brandSub}>Checker</Text>
        </View>

        {!API_READY && <Banner tone='bad' text={t('notConfigured')} />}

        <View style={styles.form}>
          <Text style={styles.label}>{t('phone')}</Text>
          <TextInput value={phone} onChangeText={setPhone} keyboardType='phone-pad' autoComplete='tel' style={styles.input} placeholder='09...' placeholderTextColor='#9A9090' />

          <Text style={[styles.label, { marginTop: 16 }]}>{t('password')}</Text>
          <View style={styles.passwordRow}>
            <TextInput value={password} onChangeText={setPassword} secureTextEntry={!visible} autoCapitalize='none' autoCorrect={false} style={[styles.input, { flex: 1, borderWidth: 0 }]} />
            <Pressable onPress={() => setVisible((v) => !v)} style={{ paddingHorizontal: 14, minHeight: touch, justifyContent: 'center' }}>
              <Text style={{ color: color.red, fontWeight: '700' }}>{visible ? t('hide') : t('show')}</Text>
            </Pressable>
          </View>

          {error && <View style={{ marginTop: 16 }}><Banner tone='bad' text={error} /></View>}
          {slow && <View style={{ marginTop: 16 }}><Banner tone='warn' text={t('waking')} /></View>}

          <Button label={loading ? t('loggingIn') : t('login')} onPress={submit} loading={loading} disabled={!API_READY || !phone.trim() || !password} style={{ marginTop: 24 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  langRow: { flexDirection: 'row', alignSelf: 'flex-end', gap: 8 },
  lang: { borderRadius: 999, borderWidth: 1, borderColor: '#FFFFFF55', paddingHorizontal: 14, paddingVertical: 8 },
  langOn: { backgroundColor: color.gold, borderColor: color.gold },
  langText: { color: '#fff', fontWeight: '700' },
  brand: { color: '#fff', fontSize: 40, fontWeight: '800' },
  brandSub: { color: color.gold, fontSize: 20, fontWeight: '700', marginTop: 2 },
  form: { backgroundColor: color.card, borderRadius: radius, padding: 20, marginTop: 8 },
  label: { fontSize: 13, fontWeight: '700', color: color.muted, marginBottom: 6 },
  input: { minHeight: touch, borderWidth: 1.5, borderColor: color.line, borderRadius: radius, paddingHorizontal: 14, fontSize: 17, color: color.dark, backgroundColor: '#fff' },
  passwordRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: color.line, borderRadius: radius },
})
