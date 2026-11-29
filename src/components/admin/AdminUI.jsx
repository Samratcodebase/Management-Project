import { useEffect, useState } from 'react'
import { api } from '../../api'
import { TIERS, initials, getErrorMessage } from '../shared/tierUtils'
import { ActivityChart } from '../shared/ActivityChart'
import { TierMix } from '../shared/TierMix'

export function AdminUI() {
  const [token, setToken] = useState(() => sessionStorage.getItem('MateRank-admin-token') || '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tab, setTab] = useState('overview')
  const [submissions, setSubmissions] = useState([])
  const [submissionPagination, setSubmissionPagination] = useState({ page: 1, pageSize: 25, totalItems: 0, totalPages: 0 })
  const [features, setFeatures] = useState([])
  const [rosters, setRosters] = useState([])
  const [rosterDrafts, setRosterDrafts] = useState({ boys: '', girls: '' })
  const [overview, setOverview] = useState(null)
  const [peopleAnalytics, setPeopleAnalytics] = useState([])
  const [peoplePagination, setPeoplePagination] = useState({ page: 1, pageSize: 25, totalItems: 0, totalPages: 0 })
  const [peopleSearch, setPeopleSearch] = useState('')
  const [peopleSort, setPeopleSort] = useState('ratings')
  const [peopleOrder, setPeopleOrder] = useState('desc')
  const [analyticsFrom, setAnalyticsFrom] = useState('')
  const [analyticsTo, setAnalyticsTo] = useState('')
  const [filterName, setFilterName] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loadingDashboard, setLoadingDashboard] = useState(true)
  const [loadingPeople, setLoadingPeople] = useState(false)
  const [loadingSubmissions, setLoadingSubmissions] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    if (!token) return
    let active = true
    const jobs = [
      api.getAdminDashboardOverview(token),
      api.getAdminPeopleAnalytics(token, { page: 1, pageSize: 25, sortBy: 'ratings', order: 'desc' }),
      api.getAdminSubmissions(token, { page: 1, pageSize: 25 }),
      api.getAdminFeatures(token),
      api.getAdminRosters(token),
    ]
    Promise.allSettled(jobs).then((results) => {
      if (!active) return
      const failures = results.filter((result) => result.status === 'rejected')
      if (failures.some((result) => result.reason.status === 401)) {
        setToken('')
        sessionStorage.removeItem('MateRank-admin-token')
        return
      }
      const [overviewResult, peopleResult, submissionsResult, featuresResult, rostersResult] = results
      if (overviewResult.status === 'fulfilled') setOverview(overviewResult.value)
      if (peopleResult.status === 'fulfilled') {
        setPeopleAnalytics(peopleResult.value.items || [])
        setPeoplePagination(peopleResult.value.pagination)
      }
      if (submissionsResult.status === 'fulfilled') {
        setSubmissions(submissionsResult.value.items || [])
        setSubmissionPagination(submissionsResult.value.pagination)
      }
      if (featuresResult.status === 'fulfilled') setFeatures(featuresResult.value || [])
      if (rostersResult.status === 'fulfilled') setRosters(rostersResult.value || [])
      if (failures.length) setToast(failures.map((result) => result.reason.message).join(' · '))
      setLoadingDashboard(false)
    })
    return () => { active = false }
  }, [token])

  const login = async (event) => {
    event.preventDefault()
    try {
      const result = await api.adminLogin(email.trim(), password)
      setToken(result.token)
      sessionStorage.setItem('MateRank-admin-token', result.token)
      setPassword('')
    } catch (error) { setToast(error.message) }
  }

  const logout = () => {
    setToken('')
    sessionStorage.removeItem('MateRank-admin-token')
  }

  const toIso = (value, endOfDay = false) => {
    if (!value) return ''
    const isoValue = value.length === 10
      ? `${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`
      : value
    return new Date(isoValue).toISOString()
  }

  const submissionFilters = (page = 1) => ({
    rankedByName: filterName.trim(),
    from: toIso(from),
    to: toIso(to, true),
    page,
    pageSize: submissionPagination.pageSize,
  })

  const refreshOverview = async (event) => {
    event?.preventDefault()
    try {
      setLoadingDashboard(true)
      setOverview(await api.getAdminDashboardOverview(token, {
        from: toIso(analyticsFrom),
        to: toIso(analyticsTo, true),
      }))
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingDashboard(false)
    }
  }

  const loadPeople = async (page = 1) => {
    setLoadingPeople(true)
    try {
      const result = await api.getAdminPeopleAnalytics(token, {
        from: toIso(analyticsFrom),
        to: toIso(analyticsTo, true),
        search: peopleSearch.trim(),
        sortBy: peopleSort,
        order: peopleOrder,
        page,
        pageSize: peoplePagination.pageSize,
      })
      setPeopleAnalytics(result.items || [])
      setPeoplePagination(result.pagination)
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingPeople(false)
    }
  }

  const refreshSubmissions = async (event, page = 1) => {
    event?.preventDefault()
    setLoadingSubmissions(true)
    try {
      const result = await api.getAdminSubmissions(token, submissionFilters(page))
      setSubmissions(result.items || [])
      setSubmissionPagination(result.pagination)
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingSubmissions(false)
    }
  }

  const exportSubmissions = async () => {
    try {
      const blob = await api.exportAdminSubmissions(token, {
        rankedByName: filterName.trim(),
        from: toIso(from),
        to: toIso(to, true),
      })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'materank-submissions.csv'
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      setToast(error.code === 'EXPORT_TOO_LARGE'
        ? 'Export is too large. Narrow the date or name filters and try again.'
        : getErrorMessage(error))
    }
  }

  const deleteSubmission = async (id) => {
    if (!window.confirm('Delete this submission?')) return
    try {
      await api.deleteSubmission(token, id)
      setToast('Submission deleted')
      await refreshSubmissions(undefined, submissionPagination.page)
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const toggleFeature = async (feature) => {
    try {
      const updated = await api.updateAdminFeature(token, feature.key, !feature.enabled)
      setFeatures((current) => current.some((item) => item.key === updated.key)
        ? current.map((item) => item.key === updated.key ? updated : item)
        : [...current, updated])
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const addPerson = async (group) => {
    const personName = rosterDrafts[group].trim()
    if (!personName) return
    try {
      const person = await api.addRosterPerson(token, group, personName)
      setRosters((current) => current.map((roster) => roster.group === group
        ? { ...roster, people: [...roster.people, person] }
        : roster))
      setRosterDrafts((current) => ({ ...current, [group]: '' }))
      setToast(`${personName} added`)
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  const removePerson = async (group, person) => {
    try {
      await api.deleteRosterPerson(token, group, person.id)
      setRosters((current) => current.map((roster) => roster.group === group
        ? { ...roster, people: roster.people.filter((item) => item.id !== person.id) }
        : roster))
    } catch (error) { setToast(getErrorMessage(error)) }
  }

  if (!token) {
    return (
      <main className="admin-login-page">
        <form className="admin-login-card" onSubmit={login}>
          <div className="brand-mark">M</div><span className="kicker">MateRank administration</span><h1>Admin sign in</h1>
          <label><span>Email</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label><span>Password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          <button className="submit-button" type="submit">Sign in</button>
          <a href="/">Back to ranking</a>
        </form>
        <div className={`toast${toast ? ' show' : ''}`}>{toast}</div>
      </main>
    )
  }

  const boys = rosters.find((roster) => roster.group === 'boys')?.people || []
  const girls = rosters.find((roster) => roster.group === 'girls')?.people || []
  const publicFeature = features.find((feature) => feature.key === 'materank.public') || {
    key: 'materank.public',
    enabled: false,
    description: 'Control whether the public MateRank app is available.',
  }
  const displayedFeatures = features.some((feature) => feature.key === publicFeature.key)
    ? features
    : [...features, publicFeature]

  return (
    <main className="admin-app">
      <aside className="admin-sidebar">
        <div className="admin-brand"><div className="brand-mark">M</div><div><strong>MateRank</strong><span>Admin</span></div></div>
        <nav>
          {['overview', 'people', 'submissions', 'rosters', 'features'].map((item) => (
            <button key={item} type="button" className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>
              {item === 'people' ? 'Classmates' : item}
            </button>
          ))}
        </nav>
        <button className="logout-button" type="button" onClick={logout}>Sign out</button>
      </aside>
      <div className="admin-main">
        {tab === 'overview' && (
          <section>
            <div className="admin-page-heading">
              <div><span>MateRank analytics</span><h1>Dashboard</h1></div>
              <div className="dashboard-period">{overview?.range?.from && overview?.range?.to
                ? `${new Date(overview.range.from).toLocaleDateString()} — ${new Date(overview.range.to).toLocaleDateString()}`
                : 'Last 30 days'}</div>
            </div>
            <div className={`public-feature-banner${publicFeature.enabled ? ' is-enabled' : ' is-disabled'}`}>
              <span className="public-feature-indicator" />
              <div><strong>Public app</strong><small>{publicFeature.enabled ? 'Live and available to visitors' : 'Offline for visitors'}</small></div>
              <button type="button" onClick={() => toggleFeature(publicFeature)}>
                {publicFeature.enabled ? 'Turn off' : 'Turn on'}
              </button>
            </div>
            <form className="analytics-filter" onSubmit={(event) => {
              refreshOverview(event)
              loadPeople(1)
            }}>
              <label><span>From</span><input type="date" value={analyticsFrom} onChange={(event) => setAnalyticsFrom(event.target.value)} /></label>
              <label><span>To</span><input type="date" value={analyticsTo} onChange={(event) => setAnalyticsTo(event.target.value)} /></label>
              <button type="submit" disabled={loadingDashboard}>Apply range</button>
              <span className="range-hint">Leave blank for the last 30 days</span>
            </form>
            <div className="metric-grid dashboard-metrics">
              <article className="metric-card metric-primary"><span>Total submissions</span><strong>{overview?.totals?.submissions ?? '—'}</strong><small>Within selected range</small></article>
              <article className="metric-card"><span>Unique raters</span><strong>{overview?.totals?.distinctRaterNames ?? '—'}</strong><small>By entered display name</small></article>
              <article className="metric-card"><span>Classmate ratings</span><strong>{overview?.totals?.assignments ?? '—'}</strong><small>Individual tier assignments</small></article>
              <article className="metric-card"><span>Managed classmates</span><strong>{boys.length + girls.length}</strong><small>{boys.length} boys · {girls.length} girls</small></article>
            </div>
            <div className="dashboard-charts">
              <article className="admin-card chart-card activity-card">
                <div className="card-title-row"><div><span className="card-kicker">Submission volume</span><h2>Activity over time</h2></div><span className="chart-caption">Daily</span></div>
                <ActivityChart overview={overview} />
              </article>
              <article className="admin-card chart-card tier-card">
                <div className="card-title-row"><div><span className="card-kicker">All assignments</span><h2>Tier distribution</h2></div></div>
                <TierMix counts={overview?.tierCounts} percentages={overview?.tierPercentages} />
                <div className="tier-total">{Object.values(overview?.tierCounts || {}).reduce((sum, count) => sum + count, 0).toLocaleString()} ratings in range</div>
              </article>
            </div>
            <div className="dashboard-bottom">
              <article className="admin-card">
                <div className="card-title-row"><div><span className="card-kicker">Latest activity</span><h2>Recent submissions</h2></div><button className="text-button" type="button" onClick={() => setTab('submissions')}>View all <span>→</span></button></div>
                {submissions.slice(0, 5).map((item) => (
                  <div className="recent-row" key={item._id}><span className="recent-avatar">{initials(item.rankedBy.name)}</span><strong>{item.rankedBy.name}</strong><time>{new Date(item.submittedAt).toLocaleString()}</time></div>
                ))}
                {!submissions.length && <div className="chart-empty">New submissions will appear here.</div>}
              </article>
              <article className="admin-card">
                <div className="card-title-row"><div><span className="card-kicker">System controls</span><h2>Feature flags</h2></div><button className="text-button" type="button" onClick={() => setTab('features')}>Manage <span>→</span></button></div>
                {features.map((feature) => (
                  <div className="feature-status" key={feature.key}><span>{feature.key}</span><b className={feature.enabled ? 'on' : 'off'}>{feature.enabled ? 'Enabled' : 'Disabled'}</b></div>
                ))}
              </article>
            </div>
          </section>
        )}
        {tab === 'people' && (
          <section>
            <div className="admin-page-heading">
              <div><span>Classmate analytics</span><h1>People</h1></div>
              <strong className="results-total">{peoplePagination.totalItems.toLocaleString()} classmates</strong>
            </div>
            <form className="people-filter" onSubmit={(event) => { event.preventDefault(); loadPeople(1) }}>
              <label className="people-search"><span>Search classmates</span><input value={peopleSearch} onChange={(event) => setPeopleSearch(event.target.value)} placeholder="Search by name…" /></label>
              <label><span>Sort by</span><select value={peopleSort} onChange={(event) => setPeopleSort(event.target.value)}>
                <option value="ratings">Most ratings</option><option value="name">Name</option>
                {TIERS.map((tier) => <option value={tier.id} key={tier.id}>{tier.id} tier count</option>)}
              </select></label>
              <label><span>Order</span><select value={peopleOrder} onChange={(event) => setPeopleOrder(event.target.value)}><option value="desc">Descending</option><option value="asc">Ascending</option></select></label>
              <button type="submit" disabled={loadingPeople}>Apply</button>
            </form>
            <div className="people-table-wrap">
              <table className="people-table">
                <thead><tr><th>Classmate</th><th>Total ratings</th><th>Tier distribution</th><th>Top tier</th></tr></thead>
                <tbody>
                  {peopleAnalytics.map((person, index) => {
                    const topTier = TIERS.reduce((top, tier) => (person.tierCounts?.[tier.id] || 0) > (person.tierCounts?.[top.id] || -1) ? tier : top, TIERS[0])
                    return (
                      <tr key={person.personName}>
                        <td><span className="person-rank">{(peoplePagination.page - 1) * peoplePagination.pageSize + index + 1}</span><strong>{person.personName}</strong></td>
                        <td><strong>{person.totalRatings.toLocaleString()}</strong><small>ratings</small></td>
                        <td><TierMix counts={person.tierCounts} percentages={person.tierPercentages} /></td>
                        <td><span className="top-tier-pill" style={{ '--tier-color': topTier.color }}>{topTier.id}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {loadingPeople && <div className="table-loading">Updating classmate analytics…</div>}
              {!loadingPeople && !peopleAnalytics.length && <div className="chart-empty">No classmates found for these filters.</div>}
            </div>
            <div className="pagination">
              <span>Page {peoplePagination.page} of {Math.max(1, peoplePagination.totalPages)} · {peoplePagination.totalItems} results</span>
              <div><button type="button" disabled={loadingPeople || peoplePagination.page <= 1} onClick={() => loadPeople(peoplePagination.page - 1)}>← Previous</button><button type="button" disabled={loadingPeople || peoplePagination.page >= peoplePagination.totalPages} onClick={() => loadPeople(peoplePagination.page + 1)}>Next →</button></div>
            </div>
          </section>
        )}
        {tab === 'submissions' && (
          <section>
            <div className="admin-page-heading">
              <div><span>Ranking responses</span><h1>Submissions</h1></div>
              <button type="button" className="export-button" onClick={exportSubmissions}>↓ Export CSV</button>
            </div>
            <form className="filter-grid" onSubmit={refreshSubmissions}>
              <label><span>Name</span><input value={filterName} onChange={(event) => setFilterName(event.target.value)} placeholder="Search student" /></label>
              <label><span>From</span><input type="datetime-local" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
              <label><span>To</span><input type="datetime-local" value={to} onChange={(event) => setTo(event.target.value)} /></label>
              <button className="submit-button" type="submit" disabled={loadingSubmissions}>Filter</button>
            </form>
            <div className={`submission-table${loadingSubmissions ? ' is-loading' : ''}`}>
              {submissions.map((submission) => (
                <article key={submission._id}>
                  <div className="submission-head"><div><strong>{submission.rankedBy.name}</strong><span>{new Date(submission.submittedAt).toLocaleString()}</span></div><button className="delete-button" type="button" onClick={() => deleteSubmission(submission._id)}>Delete</button></div>
                  <div className="assignment-list">{submission.assignments.map((assignment) => (
                    <span key={`${assignment.personName}-${assignment.tier}`}><b>{assignment.personName}</b><em>{assignment.tier}</em></span>
                  ))}</div>
                </article>
              ))}
              {!submissions.length && <div className="empty-state">{loadingSubmissions ? 'Loading submissions…' : 'No submissions found.'}</div>}
            </div>
            <div className="pagination">
              <span>{submissionPagination.totalItems.toLocaleString()} submissions · Page {submissionPagination.page} of {Math.max(1, submissionPagination.totalPages)}</span>
              <div><button type="button" disabled={loadingSubmissions || submissionPagination.page <= 1} onClick={() => refreshSubmissions(undefined, submissionPagination.page - 1)}>← Previous</button><button type="button" disabled={loadingSubmissions || submissionPagination.page >= submissionPagination.totalPages} onClick={() => refreshSubmissions(undefined, submissionPagination.page + 1)}>Next →</button></div>
            </div>
          </section>
        )}
        {tab === 'rosters' && (
          <section>
            <div className="admin-page-heading"><div><span>Name management</span><h1>Rosters</h1></div></div>
            <div className="roster-columns">
              {[['boys', boys], ['girls', girls]].map(([group, people]) => (
                <article className="admin-card" key={group}>
                  <div className="roster-card-heading"><h2>{group === 'boys' ? 'Boys' : 'Girls'}</h2><strong>{people.length}</strong></div>
                  <div className="roster-add">
                    <input
                      value={rosterDrafts[group]}
                      onChange={(event) => setRosterDrafts((current) => ({ ...current, [group]: event.target.value }))}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          addPerson(group)
                        }
                      }}
                      placeholder={`Add ${group} name`}
                      aria-label={`Add ${group} name`}
                    />
                    <button type="button" disabled={!rosterDrafts[group].trim()} onClick={() => addPerson(group)}>Add</button>
                  </div>
                  <div className="roster-person-list">{people.map((person) => (
                    <div key={person.id}><span>{person.name}</span><button type="button" onClick={() => removePerson(group, person)}>×</button></div>
                  ))}{!people.length && <div className="empty-state">No names yet.</div>}</div>
                </article>
              ))}
            </div>
          </section>
        )}
        {tab === 'features' && (
          <section>
            <div className="admin-page-heading"><div><span>System controls</span><h1>Feature flags</h1></div></div>
            <div className="feature-list">{displayedFeatures.map((feature) => (
              <label key={feature.key} className={feature.key === 'materank.public' ? 'public-feature-row' : ''}>
                <span><strong>{feature.key === 'materank.public' ? 'Public MateRank app' : feature.key}</strong><small>{feature.description}</small></span>
                <input type="checkbox" checked={feature.enabled} onChange={() => toggleFeature(feature)} />
              </label>
            ))}{!features.length && <div className="feature-notice">Only the public app flag is shown. Other flags will appear when returned by the API.</div>}</div>
          </section>
        )}
      </div>
      <div className={`toast${toast ? ' show' : ''}`}>{toast}</div>
    </main>
  )
}

