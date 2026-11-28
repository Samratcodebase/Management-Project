import { useEffect, useState } from 'react'
import { apiRequest } from './api.js'

function Admin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [admin, setAdmin] = useState(null)
  const [live, setLive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/api/admin/session')
      .then(async (session) => {
        const status = await apiRequest('/api/admin/live')
        if (active) {
          setAdmin(session.username)
          setLive(status.live)
        }
      })
      .catch((requestError) => {
        const message = requestError.message.toLowerCase()
        if (active && !message.includes('admin login required') &&
          !message.includes('admin session expired')) {
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const login = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const session = await apiRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
      const status = await apiRequest('/api/admin/live')
      setAdmin(session.username)
      setLive(status.live)
      setPassword('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const toggleLive = async () => {
    setBusy(true)
    setError('')
    try {
      const status = await apiRequest('/api/admin/live', {
        method: 'PATCH',
        body: JSON.stringify({ live: !live }),
      })
      setLive(status.live)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const logout = async () => {
    setBusy(true)
    setError('')
    try {
      await apiRequest('/api/admin/logout', { method: 'POST' })
      setAdmin(null)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-page">
      <section className="admin-card">
        <div className="admin-eyebrow">MateRank control panel</div>
        <h1>Admin Login</h1>
        {loading ? <p>Checking admin session…</p> : admin ? (
          <>
            <p className="admin-user">Signed in as {admin}</p>
            <div className={`live-status${live ? ' is-live' : ' is-off'}`}>
              MateRank is {live ? 'LIVE' : 'OFF'}
            </div>
            <button className="admin-button" type="button" onClick={toggleLive} disabled={busy}>
              {live ? 'Turn MateRank Off' : 'Turn MateRank On'}
            </button>
            <button className="admin-button secondary" type="button" onClick={logout} disabled={busy}>
              Log out
            </button>
          </>
        ) : (
          <form onSubmit={login}>
            <label htmlFor="admin-username">Username</label>
            <input
              id="admin-username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button className="admin-button" type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Log in'}
            </button>
          </form>
        )}
        {error && <p className="admin-error" role="alert">{error}</p>}
      </section>
    </main>
  )
}

export default Admin
