import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './pages.css'
import Admin from './Admin.jsx'
import App from './App.jsx'
import { apiRequest } from './api.js'

function MessagePage({ title, message }) {
  return (
    <main className="message-page">
      <section>
        <h1>{title}</h1>
        <p>{message}</p>
      </section>
    </main>
  )
}

function MateRankRoute() {
  const [state, setState] = useState({ status: 'loading', message: '' })

  useEffect(() => {
    let active = true
    apiRequest('/api/status')
      .then(({ live }) => {
        if (active) setState({ status: live ? 'live' : 'off', message: '' })
      })
      .catch((error) => {
        if (active) setState({ status: 'error', message: error.message })
      })
    return () => {
      active = false
    }
  }, [])

  if (state.status === 'live') return <App />
  if (state.status === 'off') return <MessagePage title="No Such Page Exists" />
  if (state.status === 'error') {
    return <MessagePage title="Unable to load MateRank" message={state.message} />
  }
  return <MessagePage title="Loading MateRank…" />
}

const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
const route = pathname.toLowerCase()

if (route === '/') {
  window.history.replaceState(null, '', '/MateRank')
}

document.title = route === '/admin' ? 'MateRank Admin' : 'MateRank'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {route === '/admin' ? <Admin /> : route === '/materank' || route === '/' ? <MateRankRoute /> : (
      <MessagePage title="No Such Page Exists" />
    )}
  </StrictMode>,
)
