import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, BackHandler, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import appJson from './app.json'
import type { AppUser, CheckinTrip } from './src/api'
import { makeT } from './src/i18n'
import LoginScreen from './src/screens/LoginScreen'
import SettingsScreen from './src/screens/SettingsScreen'
import SetupScreen from './src/screens/SetupScreen'
import TripScreen from './src/screens/TripScreen'
import TripsScreen from './src/screens/TripsScreen'
import {
  clearAuth, getLang, getSession, getToken, getUser, isSetupDone, markSetupDone, saveAuth, saveLang, type Lang,
} from './src/storage'
import { color } from './src/theme'
import { stopSharing } from './src/tracking/controller'

type Screen = 'boot' | 'login' | 'setup' | 'trips' | 'trip' | 'settings'

export default function App() {
  const [screen, setScreen] = useState<Screen>('boot')
  const [lang, setLangState] = useState<Lang>('en')
  const [token, setToken] = useState<string | null>(null)
  const [user, setUser] = useState<AppUser | null>(null)
  const [trip, setTrip] = useState<CheckinTrip | null>(null)
  const [sharing, setSharing] = useState(false)
  const t = useMemo(() => makeT(lang), [lang])

  useEffect(() => {
    ;(async () => {
      const [savedLang, savedToken, savedUser, setup] = await Promise.all([getLang(), getToken(), getUser(), isSetupDone()])
      setLangState(savedLang)
      if (savedToken && savedUser) {
        setToken(savedToken)
        setUser(savedUser)
        setScreen(setup ? 'trips' : 'setup')
      } else setScreen('login')
    })()
  }, [])

  const setLang = (l: Lang) => {
    setLangState(l)
    saveLang(l)
  }

  const goLogin = useCallback(async () => {
    await clearAuth()
    setToken(null)
    setUser(null)
    setTrip(null)
    setScreen('login')
  }, [])

  const logout = useCallback(async () => {
    await stopSharing() // a logged-out phone must never keep sharing
    await goLogin()
  }, [goLogin])

  // The phone's back button goes up one level instead of leaving the app
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'trip' || screen === 'settings') {
        setScreen('trips')
        return true
      }
      return false
    })
    return () => sub.remove()
  }, [screen])

  if (screen === 'boot') {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.navy }}><ActivityIndicator color={color.gold} /></View>
  }

  return (
    <SafeAreaProvider>
      <StatusBar style='light' />
      {screen === 'login' && (
        <LoginScreen
          t={t}
          lang={lang}
          setLang={setLang}
          onLoggedIn={async (newToken, newUser) => {
            await saveAuth(newToken, newUser)
            setToken(newToken)
            setUser(newUser)
            setScreen((await isSetupDone()) ? 'trips' : 'setup')
          }}
        />
      )}
      {screen === 'setup' && <SetupScreen t={t} lang={lang} setLang={setLang} onReady={async () => { await markSetupDone(); setScreen('trips') }} />}
      {screen === 'trips' && user && token && (
        <TripsScreen t={t} lang={lang} setLang={setLang} user={user} token={token} onOpen={(next) => { setTrip(next); setScreen('trip') }} onSettings={async () => { setSharing(!!(await getSession())); setScreen('settings') }} onLoginNeeded={goLogin} />
      )}
      {screen === 'trip' && trip && token && (
        <TripScreen t={t} lang={lang} setLang={setLang} trip={trip} token={token} onBack={() => setScreen('trips')} onLoginNeeded={goLogin} onChanged={setTrip} />
      )}
      {screen === 'settings' && user && (
        <SettingsScreen t={t} lang={lang} setLang={setLang} user={user} version={appJson.expo.version} sharing={sharing} onSetup={() => setScreen('setup')} onLogout={logout} onBack={() => setScreen('trips')} />
      )}
    </SafeAreaProvider>
  )
}
