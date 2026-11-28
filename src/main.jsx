import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const path = window.location.pathname.replace(/\/+$/, '') || '/'

if (path !== '/MateRank') {
  window.history.replaceState(null, '', '/MateRank')
}

document.title = 'MateRank'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
