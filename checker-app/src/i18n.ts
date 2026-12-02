import type { Lang } from './storage'

// All the words in the app are here. The Amharic is a first draft: have a native speaker read it
// before it reaches checkers.
const en = {
  phone: 'Phone number', password: 'Password', show: 'Show', hide: 'Hide', login: 'Log in', loggingIn: 'Logging in...',
  wrongCreds: 'Wrong phone number or password', noConnection: 'No connection. Check your signal and try again.',
  waking: 'The server is waking up. This can take up to a minute. Please wait.',
  notStaff: 'This app is for checkers. Please use a checker account.', suspended: 'This company is suspended. Contact MugoBus.',
  changePassword: 'Please change your temporary password on the MugoBus website first, then log in again.',
  notConfigured: 'This build has no server address. Rebuild the app with EXPO_PUBLIC_API_URL set.',
  setupTitle: 'Set up this phone', setupLead: 'Do these three things once, so the location keeps being shared with the screen off.',
  setupLocation: 'Location: allow all the time', setupLocationHelp: 'Choose "Allow all the time", not "only while using the app".',
  setupLocationBtn: 'Allow location', setupOpenSettings: 'Open phone settings',
  setupNotifications: 'Notifications: allowed', setupNotificationsHelp: 'Phone settings, Apps, MugoBus Checker, Notifications: turn on. The sharing notice must be visible.',
  setupBattery: 'Battery: do not restrict', setupBatteryHelp: 'Phone settings, Apps, MugoBus Checker, Battery: choose "Unrestricted" or "No restrictions". On Tecno, Infinix, Itel, Xiaomi and Samsung also allow "autostart" or "run in background".',
  done: 'Done', imReady: "I'm ready",
  trips: 'Trips', yesterday: 'Yesterday', today: 'Today', tomorrow: 'Tomorrow', noTrips: 'No trips on this day', refresh: 'Pull down to refresh',
  seatsSold: 'sold', boarded: 'boarded', notStarted: 'Not started', live: 'Live', ended: 'Ended',
  sharingBanner: 'Sharing location: {x}', tripDetails: 'Trip',
  startTrip: 'Start trip', startWindow: 'You can start a trip up to 3 hours before it leaves.',
  shareHere: 'Share location from this phone', endTrip: 'End trip', endTitle: 'End this trip?',
  endBody: 'Passengers will stop seeing the bus.', cancel: 'Cancel', yesEnd: 'Yes, end trip', tripEnded: 'Trip ended',
  tripEndedBody: 'Location is no longer shared.', back: 'Back to trips',
  sharing: 'Sharing location', starting: 'Starting...', lastSent: 'Last sent {x} ago',
  noSignalFor: 'No signal for {x}', stopped: 'Location sharing stopped', tapToFix: 'Fix it',
  gpsOff: 'Location is off. Turn on GPS.', tripNotLive: 'This trip is not live any more.', loginAgain: 'Please log in again.',
  notAllowed: 'This account can no longer share this trip.', rejected: 'The server did not accept the position.',
  accuracy: 'Accuracy about {x} m', keepOpen: 'Do not close the app from the recent apps list. You can turn the screen off.',
  settings: 'Settings', language: 'Language', loggedInAs: 'Logged in as', version: 'Version', logout: 'Log out',
  phoneSetup: 'Phone setup', logoutWhileSharing: 'You are sharing a trip. Logging out stops sharing. Log out anyway?',
  loadFailed: 'Could not load trips', retry: 'Try again', fixPermission: 'Location permission is needed. Open the settings and allow "all the time".',
  permissionNeeded: 'Location is needed',
  loginSubtitle: 'Ticket checker app', staffLogin: 'Staff login',
  setupEyebrow: 'One-time setup', readiness: 'Phone readiness', setupProgress: '{x} of 3 ready', actionNeeded: 'Action needed', ready: 'Ready',
  setupReadyNote: 'All set. You can start your shift.', setupWaitNote: 'The button turns on when all 3 are ready.',
  leavesIn: 'Leaves in {x}', dueAgo: 'Was due {x} ago', departure: 'Scheduled departure',
  seatCapacity: 'Seats', soldOf: '{x} of {y} seats sold', percentSold: '{x}% sold', notBoarded: '{x} not boarded',
  locationReady: 'Location is ready', locationNotReady: 'Location needs permission', startNote: 'Sharing starts when you tap Start trip.',
  lastSentShort: 'Last sent', speed: 'Speed', accuracyShort: 'Accuracy', kmh: 'km/h',
  connecting: 'Connecting', retrying: 'Still trying', weakSignal: 'Weak signal', sharingStopped: 'Sharing stopped', resume: 'Resume sharing from this phone',
  summary: 'Trip summary', duration: 'Duration', startedLabel: 'Started', endedLabel: 'Ended', plate: 'Bus',
  officer: 'Signed in', roleChecker: 'Checker', roleManager: 'Manager', openTrip: 'Open', tripsCount: 'Trips',
  seatsWord: 'seats', busStandard: 'Standard bus', busLuxury: 'Luxury bus', busMinibus: 'Minibus',
} as const

type Key = keyof typeof en

const am: Record<Key, string> = {
  phone: 'ስልክ ቁጥር', password: 'የይለፍ ቃል', show: 'አሳይ', hide: 'ደብቅ', login: 'ግባ', loggingIn: 'በመግባት ላይ...',
  wrongCreds: 'ስልክ ቁጥሩ ወይም የይለፍ ቃሉ ትክክል አይደለም', noConnection: 'ግንኙነት የለም። ኔትወርክዎን ያረጋግጡ እና እንደገና ይሞክሩ።',
  waking: 'አገልግሎቱ እየተነሳ ነው። እስከ አንድ ደቂቃ ሊወስድ ይችላል። እባክዎ ይጠብቁ።',
  notStaff: 'ይህ መተግበሪያ ለቼከሮች ነው። እባክዎ የቼከር መለያ ይጠቀሙ።', suspended: 'ይህ ኩባንያ ታግዷል። MugoBusን ያግኙ።',
  changePassword: 'እባክዎ በመጀመሪያ ጊዜያዊ የይለፍ ቃልዎን በMugoBus ድረ ገጽ ይቀይሩ፣ ከዚያ እንደገና ይግቡ።',
  notConfigured: 'ይህ ስሪት የአገልጋይ አድራሻ የለውም። መተግበሪያውን እንደገና ይገንቡ።',
  setupTitle: 'ይህን ስልክ ያዘጋጁ', setupLead: 'ስክሪኑ ሲጠፋም አካባቢው መላኩን እንዲቀጥል እነዚህን ሦስት ነገሮች አንድ ጊዜ ያድርጉ።',
  setupLocation: 'አካባቢ፦ ሁልጊዜ ፍቀድ', setupLocationHelp: '"ሁልጊዜ ፍቀድ" የሚለውን ይምረጡ፣ "መተግበሪያው ሲከፈት ብቻ" አይደለም።',
  setupLocationBtn: 'አካባቢን ፍቀድ', setupOpenSettings: 'የስልክ ቅንብር ክፈት',
  setupNotifications: 'ማሳወቂያዎች፦ ተፈቅደዋል', setupNotificationsHelp: 'የስልክ ቅንብር፣ መተግበሪያዎች፣ MugoBus Checker፣ ማሳወቂያዎች፦ ያብሩ። የመላክ ማሳወቂያው መታየት አለበት።',
  setupBattery: 'ባትሪ፦ አይገደብ', setupBatteryHelp: 'የስልክ ቅንብር፣ መተግበሪያዎች፣ MugoBus Checker፣ ባትሪ፦ "ያልተገደበ" ይምረጡ። በTecno፣ Infinix፣ Itel፣ Xiaomi እና Samsung ስልኮች "autostart" ወይም "በጀርባ ያሂድ" የሚለውንም ይፍቀዱ።',
  done: 'ተጠናቀቀ', imReady: 'ዝግጁ ነኝ',
  trips: 'ጉዞዎች', yesterday: 'ትናንት', today: 'ዛሬ', tomorrow: 'ነገ', noTrips: 'በዚህ ቀን ጉዞ የለም', refresh: 'ለማደስ ወደ ታች ይጎትቱ',
  seatsSold: 'የተሸጡ', boarded: 'የተሳፈሩ', notStarted: 'አልተጀመረም', live: 'በጉዞ ላይ', ended: 'ተጠናቋል',
  sharingBanner: 'አካባቢ እየተላከ ነው፦ {x}', tripDetails: 'ጉዞ',
  startTrip: 'ጉዞ ጀምር', startWindow: 'ጉዞ ከመነሳቱ እስከ 3 ሰዓት በፊት መጀመር ይችላሉ።',
  shareHere: 'አካባቢን ከዚህ ስልክ ላክ', endTrip: 'ጉዞ አብቅት', endTitle: 'ጉዞውን ማብቃት ይፈልጋሉ?',
  endBody: 'ተሳፋሪዎች አውቶቡሱን ማየት ያቆማሉ።', cancel: 'ተወው', yesEnd: 'አዎ፣ አብቃ', tripEnded: 'ጉዞ ተጠናቋል',
  tripEndedBody: 'አካባቢ ከአሁን በኋላ አይላክም።', back: 'ወደ ጉዞዎች ተመለስ',
  sharing: 'አካባቢ በመላክ ላይ', starting: 'በመጀመር ላይ...', lastSent: 'የመጨረሻ ላክ፦ ከ{x} በፊት',
  noSignalFor: 'ለ{x} ምልክት የለም', stopped: 'የአካባቢ መላክ ቆሟል', tapToFix: 'አስተካክል',
  gpsOff: 'አካባቢ ጠፍቷል። ጂፒኤስን ያብሩ።', tripNotLive: 'ይህ ጉዞ ከአሁን በኋላ አልቋል።', loginAgain: 'እባክዎ እንደገና ይግቡ።',
  notAllowed: 'ይህ መለያ ይህን ጉዞ መላክ አይችልም።', rejected: 'አገልጋዩ አቀማመጡን አልተቀበለውም።',
  accuracy: 'ትክክለኛነት ወደ {x} ሜ', keepOpen: 'መተግበሪያውን ከቅርብ ጊዜ መተግበሪያዎች ዝርዝር አይዝጉት። ስክሪኑን ማጥፋት ይችላሉ።',
  settings: 'ቅንብር', language: 'ቋንቋ', loggedInAs: 'የገቡት እንደ', version: 'ስሪት', logout: 'ውጣ',
  phoneSetup: 'የስልክ ዝግጅት', logoutWhileSharing: 'ጉዞ እየላኩ ነው። መውጣት መላክን ያቆማል። ቢሆንም ይውጡ?',
  loadFailed: 'ጉዞዎችን መጫን አልተቻለም', retry: 'እንደገና ሞክር', fixPermission: 'የአካባቢ ፈቃድ ያስፈልጋል። ቅንብሩን ከፍተው "ሁልጊዜ ፍቀድ" ይምረጡ።',
  permissionNeeded: 'አካባቢ ያስፈልጋል',
  loginSubtitle: 'የቼከር መተግበሪያ', staffLogin: 'የሰራተኛ መግቢያ',
  setupEyebrow: 'የአንድ ጊዜ ዝግጅት', readiness: 'የስልክ ዝግጁነት', setupProgress: '{x} ከ3 ዝግጁ', actionNeeded: 'እርምጃ ያስፈልጋል', ready: 'ዝግጁ',
  setupReadyNote: 'ሁሉም ተዘጋጅቷል። ሥራዎን መጀመር ይችላሉ።', setupWaitNote: 'ሦስቱም ዝግጁ ሲሆኑ አዝራሩ ይበራል።',
  leavesIn: 'ከ{x} በኋላ ይነሳል', dueAgo: 'ከ{x} በፊት መነሳት ነበረበት', departure: 'የመነሻ ሰዓት',
  seatCapacity: 'መቀመጫዎች', soldOf: '{x} ከ{y} መቀመጫዎች ተሽጠዋል', percentSold: '{x}% ተሽጧል', notBoarded: '{x} አልተሳፈሩም',
  locationReady: 'አካባቢ ዝግጁ ነው', locationNotReady: 'አካባቢ ፈቃድ ያስፈልጋል', startNote: 'ጉዞ ሲጀምሩ መላክ ይጀምራል።',
  lastSentShort: 'የመጨረሻ ላክ', speed: 'ፍጥነት', accuracyShort: 'ትክክለኛነት', kmh: 'ኪ.ሜ/ሰ',
  connecting: 'በመገናኘት ላይ', retrying: 'አሁንም እየሞከረ ነው', weakSignal: 'ደካማ ምልክት', sharingStopped: 'መላክ ቆሟል', resume: 'ከዚህ ስልክ መላክ ቀጥል',
  summary: 'የጉዞ ማጠቃለያ', duration: 'የቆይታ ጊዜ', startedLabel: 'የተጀመረው', endedLabel: 'የተጠናቀቀው', plate: 'አውቶቡስ',
  officer: 'የገቡት', roleChecker: 'ተቆጣጣሪ', roleManager: 'አስተዳዳሪ', openTrip: 'ክፈት', tripsCount: 'ጉዞዎች',
  seatsWord: 'መቀመጫ', busStandard: 'መደበኛ አውቶቡስ', busLuxury: 'ቅንጡ አውቶቡስ', busMinibus: 'ሚኒባስ',
}

export type TKey = Key
export type T = (key: Key, vars?: Record<string, string | number>) => string

export function makeT(lang: Lang): T {
  const dict: Record<Key, string> = lang === 'am' ? am : en
  return (key, vars) => Object.entries(vars ?? {}).reduce((text, [name, value]) => text.replace(`{${name}}`, String(value)), dict[key])
}
