import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource/dela-gothic-one/latin-400.css'
import './styles.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <>
    <App />
    <Analytics />
  </>,
)
