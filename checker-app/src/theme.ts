// The look of the app, taken from the Google Stitch design: a dark navy login, light inner
// screens under a near-black header, MugoBus red for actions and gold for small accents.
export const color = {
  // brand
  red: '#C0392B',
  redDark: '#9E2016',
  gold: '#E5A93B',
  goldSoft: '#F6BE39',
  // login
  navy: '#0A0E17',
  navyCard: '#101726',
  navyLine: 'rgba(255,255,255,0.08)',
  navyMuted: '#8B9BB4',
  navyDim: '#52627A',
  // inner screens
  header: '#1E1B1B',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  line: '#E2E8F0',
  ink: '#0F172A',
  slate: '#64748B',
  slateLight: '#94A3B8',
  fill: '#F1F5F9',
  fillSoft: '#F8FAFC',
  // status
  emerald: '#10B981',
  emeraldDark: '#047857',
  emeraldBg: '#ECFDF5',
  emeraldLine: '#A7F3D0',
  amber: '#D97706',
  amberDark: '#92400E',
  amberBg: '#FFFBEB',
  amberLine: '#FDE68A',
  rose: '#E11D48',
  roseBg: '#FFF1F2',
  roseLine: '#FECDD3',
  redTint: '#FEF2F2',
} as const

export const radius = { small: 10, card: 16, hero: 24, button: 14 } as const
export const touch = 56 // the smallest height of anything you tap
