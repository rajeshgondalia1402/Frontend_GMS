import { createRoot } from 'react-dom/client'
import { initLanguage } from './i18n'
import { hideBootLoader } from './lib/bootLoader'
import { initPwa } from './lib/pwa'
import './index.css'

// Before React mounts, so an early `beforeinstallprompt` is not missed.
initPwa()

// No <StrictMode>: in development it mounts every page twice on purpose, which
// sent each page's API calls twice under `npm run dev` (e.g. opening Vehicles
// fired GET /auth/vehicle two times). Production builds were never affected.
async function start() {
  // The language comes first: some texts are built as the app's files load.
  await initLanguage()
  const { default: App } = await import('./App')
  createRoot(document.getElementById('root')!).render(<App />)
  // One moment for React to draw the first screen underneath.
  window.setTimeout(hideBootLoader, 60)
}

void start()
