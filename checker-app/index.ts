// The background task must be defined before anything else, so the phone can run it even when
// no screen is open. Keep this import first.
import './src/tracking/task'

import { registerRootComponent } from 'expo'
import App from './App'

registerRootComponent(App)
