import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { color, radius, touch } from './theme'

type Tone = 'info' | 'ok' | 'warn' | 'bad'
const tones: Record<Tone, { fg: string; bg: string }> = {
  info: { fg: color.info, bg: color.infoBg },
  ok: { fg: color.green, bg: color.greenBg },
  warn: { fg: color.amber, bg: color.amberBg },
  bad: { fg: color.danger, bg: color.dangerBg },
}

export function Button({ label, onPress, variant = 'primary', disabled, loading, style }: {
  label: string
  onPress: () => void
  variant?: 'primary' | 'outline' | 'danger'
  disabled?: boolean
  loading?: boolean
  style?: ViewStyle
}) {
  const off = disabled || loading
  const bg = variant === 'primary' ? color.red : variant === 'danger' ? 'transparent' : 'transparent'
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? color.danger : color.dark
  const border = variant === 'primary' ? color.red : variant === 'danger' ? color.danger : color.line
  return (
    <Pressable
      accessibilityRole='button'
      onPress={onPress}
      disabled={off}
      android_ripple={{ color: '#00000022' }}
      style={[styles.button, { backgroundColor: bg, borderColor: border, opacity: off ? 0.5 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>}
    </Pressable>
  )
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function Chip({ label, tone = 'info' }: { label: string; tone?: Tone }) {
  return (
    <View style={[styles.chip, { backgroundColor: tones[tone].bg }]}>
      <Text style={[styles.chipText, { color: tones[tone].fg }]}>{label}</Text>
    </View>
  )
}

export function Banner({ text, tone = 'info', onPress }: { text: string; tone?: Tone; onPress?: () => void }) {
  const Body = (
    <View style={[styles.banner, { backgroundColor: tones[tone].bg }]}>
      <Text style={[styles.bannerText, { color: tones[tone].fg }]}>{text}</Text>
    </View>
  )
  return onPress ? <Pressable onPress={onPress}>{Body}</Pressable> : Body
}

export const toneOf = tones

const styles = StyleSheet.create({
  button: { minHeight: touch, borderRadius: radius, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  buttonText: { fontSize: 17, fontWeight: '700' },
  card: { backgroundColor: color.card, borderRadius: radius, borderWidth: 1, borderColor: color.line, padding: 16 },
  chip: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 12, fontWeight: '700' },
  banner: { borderRadius: radius, padding: 12 },
  bannerText: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
})
