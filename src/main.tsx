import React from 'react'
import ReactDOM from 'react-dom/client'
import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import App from './App'
import { auditAssetsDev } from './assets/assetAudit'
import { auditSoundsDev } from './assets/soundAudit'
import './style.css'

if (import.meta.env.DEV) {
  // Dev-only: validates asset completeness and dimensions as you drop files into src/assets/.
  auditAssetsDev()
  auditSoundsDev()
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MantineProvider defaultColorScheme="dark">
      <Notifications position="top-right" />
      <App />
    </MantineProvider>
  </React.StrictMode>,
)


