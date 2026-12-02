import { useEffect, useRef, type ReactNode } from 'react'
import { ActivityIndicator, Animated, Easing, Modal, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon, type IconName } from './icons'
import type { Lang } from './storage'
import { color, radius, touch } from './theme'

export type Tone = 'neutral' | 'ok' | 'warn' | 'bad'
export const tones: Record<Tone, { fg: string; bg: string; line: string; dot: string }> = {
  neutral: { fg: color.slate, bg: color.fill, line: color.line, dot: color.slateLight },
  ok: { fg: color.emeraldDark, bg: color.emeraldBg, line: color.emeraldLine, dot: color.emerald },
  warn: { fg: color.amberDark, bg: color.amberBg, line: color.amberLine, dot: color.amber },
  bad: { fg: color.rose, bg: color.roseBg, line: color.roseLine, dot: color.rose },
}

type ButtonVariant = 'primary' | 'dark' | 'outline' | 'danger' | 'subtle'

export function Button({ label, onPress, variant = 'primary', icon, disabled, loading, style }: {
  label: string
  onPress: () => void
  variant?: ButtonVariant
  icon?: IconName
  disabled?: boolean
  loading?: boolean
  style?: ViewStyle
}) {
  const off = disabled || loading
  const look: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: color.red, fg: '#fff', border: color.red },
    dark: { bg: color.ink, fg: '#fff', border: color.ink },
    outline: { bg: color.card, fg: color.ink, border: color.line },
    danger: { bg: color.card, fg: color.rose, border: color.roseLine },
    subtle: { bg: color.fill, fg: color.ink, border: color.fill },
  }
  const v = look[variant]
  return (
    <Pressable
      accessibilityRole='button'
      onPress={onPress}
      disabled={off}
      android_ripple={{ color: '#00000020' }}
      style={({ pressed }) => [styles.button, { backgroundColor: pressed && variant === 'primary' ? color.redDark : v.bg, borderColor: v.border, opacity: off ? 0.45 : 1 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon && <Icon name={icon} size={20} color={v.fg} />}
          <Text style={[styles.buttonText, { color: v.fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  )
}

export function Card({ children, style, hero }: { children: ReactNode; style?: ViewStyle; hero?: boolean }) {
  return <View style={[styles.card, hero && styles.cardHero, style]}>{children}</View>
}

export function Pill({ label, tone = 'neutral', icon, dot }: { label: string; tone?: Tone; icon?: IconName; dot?: boolean }) {
  const c = tones[tone]
  return (
    <View style={[styles.pill, { backgroundColor: c.bg, borderColor: c.line }]}>
      {dot && <View style={[styles.dot, { backgroundColor: c.dot }]} />}
      {icon && <Icon name={icon} size={13} color={c.fg} />}
      <Text style={[styles.pillText, { color: c.fg }]}>{label}</Text>
    </View>
  )
}

export function Banner({ text, tone = 'neutral', icon, actionLabel, onAction }: { text: string; tone?: Tone; icon?: IconName; actionLabel?: string; onAction?: () => void }) {
  const c = tones[tone]
  return (
    <View style={[styles.banner, { backgroundColor: c.bg, borderColor: c.line }]}>
      {icon && <Icon name={icon} size={20} color={c.fg} />}
      <Text style={[styles.bannerText, { color: c.fg }]}>{text}</Text>
      {actionLabel && onAction && (
        <Pressable onPress={onAction} hitSlop={8} style={{ paddingHorizontal: 6, paddingVertical: 4 }}>
          <Text style={{ color: c.fg, fontWeight: '800', fontSize: 13 }}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  )
}

/** A dot that pulses, for "live" */
export function PulseDot({ tone = 'ok', size = 10 }: { tone?: Tone; size?: number }) {
  const opacity = useRef(new Animated.Value(1)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [opacity])
  return <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tones[tone].dot, opacity }} />
}

export function ProgressBar({ value, tone = 'ok' }: { value: number; tone?: Tone | 'brand' }) {
  const fill = tone === 'brand' ? color.red : tones[tone].dot
  return (
    <View style={styles.track}>
      <View style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: '100%', borderRadius: 999, backgroundColor: fill }} />
    </View>
  )
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>
}

/** The English / Amharic switch, in the header and on the login screen */
export function LangPill({ lang, onChange, dark = true }: { lang: Lang; onChange: (l: Lang) => void; dark?: boolean }) {
  return (
    <Pressable
      accessibilityLabel='Language'
      onPress={() => onChange(lang === 'en' ? 'am' : 'en')}
      style={[styles.lang, { backgroundColor: dark ? 'rgba(255,255,255,0.1)' : color.fill }]}
    >
      <Text style={{ color: lang === 'en' ? color.goldSoft : 'rgba(255,255,255,0.7)', fontWeight: lang === 'en' ? '800' : '500', fontSize: 12 }}>EN</Text>
      <Text style={{ color: 'rgba(255,255,255,0.35)', marginHorizontal: 4 }}>/</Text>
      <Text style={{ color: lang === 'am' ? color.goldSoft : 'rgba(255,255,255,0.7)', fontWeight: lang === 'am' ? '800' : '500', fontSize: 12 }}>አማ</Text>
    </Pressable>
  )
}

/** The dark bar at the top of every screen except the login */
export function AppHeader({ lang, onLang, onBack, onSettings }: { lang: Lang; onLang: (l: Lang) => void; onBack?: () => void; onSettings?: () => void }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ backgroundColor: color.header, paddingTop: insets.top }}>
      <View style={styles.headerRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          {onBack && (
            <Pressable accessibilityLabel='Back' onPress={onBack} hitSlop={8} style={styles.headerIcon}>
              <Icon name='arrow-back' size={22} color='rgba(255,255,255,0.85)' />
            </Pressable>
          )}
          <Text style={styles.brand} numberOfLines={1}>
            MugoBus <Text style={{ color: color.goldSoft, fontWeight: '500' }}>Checker</Text>
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <LangPill lang={lang} onChange={onLang} />
          {onSettings && (
            <Pressable accessibilityLabel='Settings' onPress={onSettings} hitSlop={8} style={[styles.headerIcon, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
              <Icon name='settings' size={19} color='#fff' />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  )
}

/** A sheet that slides up from the bottom over a dark scrim (used to confirm ending a trip) */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={visible} transparent animationType='fade' onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Pressable style={[styles.sheet, { paddingBottom: 24 + insets.bottom }]} onPress={() => {}}>
          <View style={styles.handle} />
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  button: { minHeight: touch, borderRadius: radius.button, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  buttonInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  card: { backgroundColor: color.card, borderRadius: radius.card, borderWidth: 1, borderColor: color.line, padding: 16 },
  cardHero: { borderRadius: radius.hero, padding: 22 },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 11.5, fontWeight: '700' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.card, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11 },
  bannerText: { flex: 1, fontSize: 13.5, lineHeight: 19, fontWeight: '600' },
  track: { height: 8, borderRadius: 999, backgroundColor: color.fill, overflow: 'hidden' },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: color.slate, textTransform: 'uppercase' },
  lang: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, paddingHorizontal: 11, height: 30 },
  headerRow: { height: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: -0.2, flexShrink: 1 },
  scrim: { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 22, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: color.line, marginBottom: 18 },
})
