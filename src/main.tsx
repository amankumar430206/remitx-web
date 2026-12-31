import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles/globals.css'
import App from './App'
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt'
import { PwaInstallPrompt } from './components/PwaInstallPrompt'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <PwaUpdatePrompt />
    <PwaInstallPrompt />
  </StrictMode>
)
