import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../api'
import { TIERS, getErrorMessage, createId } from '../shared/tierUtils'
import { PersonCard } from '../shared/PersonCard'

export function PublicUI() {
  const [publicAccess, setPublicAccess] = useState('checking')
  const [accessAttempt, setAccessAttempt] = useState(0)
  const [title, setTitle] = useState('My People Ranking')
  const [people, setPeople] = useState([])
  const [personName, setPersonName] = useState('')
  const [studentName, setStudentName] = useState('')
  const [toast, setToast] = useState('')
  const [loadingRoster, setLoadingRoster] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submittedRef = useRef(false)
  const submittingRef = useRef(false)
  const touchRef = useRef({ card: null, id: null, pointerId: null, startX: 0, startY: 0, moved: false })

  useEffect(() => {
    let active = true
    api.listRankings()
      .then(() => {
        if (active) setPublicAccess('available')
      })
      .catch((error) => {
        if (!active) return
        setPublicAccess(error.code === 'FEATURE_DISABLED' ? 'disabled' : 'error')
        setToast(error.message)
      })
    return () => { active = false }
  }, [accessAttempt])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    const move = (event) => {
      const touch = touchRef.current
      if (!touch.card || event.pointerId !== touch.pointerId) return
      if (Math.hypot(event.clientX - touch.startX, event.clientY - touch.startY) > 9) {
        touch.moved = true
        touch.card.classList.add('dragging')
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-tier]')
        document.querySelectorAll('.over').forEach((element) => element.classList.toggle('over', element === target))
      }
    }
    const up = (event) => {
      const touch = touchRef.current
      if (!touch.card || event.pointerId !== touch.pointerId) return
      if (touch.moved) {
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-tier]')
        if (target) {
          const tier = target.dataset.tier === 'unranked' ? null : target.dataset.tier
          setPeople((current) => current.map((person) => person.id === touch.id ? { ...person, tier } : person))
        }
      }
      document.querySelectorAll('.over,.dragging').forEach((element) => element.classList.remove('over', 'dragging'))
      touchRef.current = { card: null, id: null, pointerId: null, startX: 0, startY: 0, moved: false }
    }
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerup', up)
    return () => {
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', up)
    }
  }, [])

  const loadRoster = async (group) => {
    setLoadingRoster(group)
    try {
      const result = await api.getRoster(group)
      const rosterPeople = result?.people || []
      submittedRef.current = false
      setPeople(rosterPeople.map((person) => ({
        id: createId(person),
        name: person.name,
        image: '',
        tier: null,
      })))
      setToast(rosterPeople.length
        ? `${group === 'both' ? 'Both groups' : group[0].toUpperCase() + group.slice(1)} loaded`
        : `No ${group === 'both' ? 'roster names' : `${group} names`} configured. Add names in Admin.`)
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      setLoadingRoster('')
    }
  }

  const submitRanking = useCallback(async (automatic = false, nameOverride = '') => {
    if (submittedRef.current || submittingRef.current) return
    const name = (nameOverride || studentName).trim()
    if (!name) {
      if (!automatic) setToast('Enter your name')
      return
    }
    const assignments = people.filter((person) => person.tier).map((person) => ({
      personName: person.name,
      tier: person.tier,
    }))
    if (!people.length) {
      if (!automatic) setToast('Load a roster first')
      return
    }
    if (assignments.length !== people.length) {
      if (!automatic) setToast(`Rank ${people.length - assignments.length} remaining people`)
      return
    }
    submittingRef.current = true
    setSubmitting(true)
    try {
      await api.submitRanking({ rankedBy: { name }, assignments })
      submittedRef.current = true
      setToast('Ranking submitted')
    } catch (error) {
      setToast(getErrorMessage(error))
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }, [people, studentName])

  const setTier = (id, tier) => {
    const currentPerson = people.find((person) => person.id === id)
    if (!currentPerson || currentPerson.tier === tier) return
    const wasIncomplete = people.some((person) => !person.tier)
    const next = people.map((person) => person.id === id ? { ...person, tier } : person)
    submittedRef.current = false
    setPeople(next)
    if (wasIncomplete && next.length && next.every((person) => person.tier) && studentName.trim()) {
      window.setTimeout(() => submitRanking(true), 0)
    }
  }

  const addPerson = () => {
    const name = personName.trim()
    if (!name) return
    submittedRef.current = false
    setPeople((current) => [...current, { id: crypto.randomUUID?.() || `${name}-${Date.now()}`, name, image: '', tier: null }])
    setPersonName('')
  }

  const removePerson = (id) => {
    submittedRef.current = false
    setPeople((current) => current.filter((person) => person.id !== id))
  }

  const reset = () => {
    submittedRef.current = false
    setPeople((current) => current.map((person) => ({ ...person, tier: null })))
  }

  const rankedCount = people.filter((person) => person.tier).length

  if (publicAccess !== 'available') {
    return (
      <main className="public-access-page">
        <section className="public-access-card">
          <div className="logo">T</div>
          <div className="eyebrow">MateRank</div>
          <h1>{publicAccess === 'checking' ? 'Checking availability' : publicAccess === 'disabled' ? 'Taking a break' : 'Unable to load MateRank'}</h1>
          <p>
            {publicAccess === 'checking'
              ? 'Just a moment while we check whether ranking is available.'
              : publicAccess === 'disabled'
                ? 'MateRank is currently unavailable. Please check back later.'
                : 'We couldn’t verify MateRank availability. Please try again.'}
          </p>
          {publicAccess === 'checking' ? <div className="access-spinner" aria-label="Loading" /> : (
            <button type="button" className="primary" onClick={() => {
              setPublicAccess('checking')
              setAccessAttempt((attempt) => attempt + 1)
            }}>Try again</button>
          )}
        </section>
      </main>
    )
  }

  return (
    <main className="app">
      <header className="top">
        <div className="brand">
          <div className="logo">T</div>
          <div><div className="eyebrow">Build your ranking</div><h1>MateRank</h1></div>
        </div>
        <div className="top-actions">
          <button className="ghost" type="button" onClick={reset}>Reset list</button>
          <button type="button" onClick={() => window.print()}>Export PNG</button>
          <button className="primary" type="button" onClick={async () => {
            await navigator.clipboard?.writeText(JSON.stringify({ title, people }, null, 2)).catch(() => {})
            setToast('Ranking copied')
          }}>Share / Copy</button>
        </div>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow">Your tier list</div>
          <h2><input className="list-title" value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Tier list title" /></h2>
          <p>Add people, then drag them into the tier where they belong.</p>
        </div>
        <div className="stats"><span><strong>{people.length}</strong> people</span><span><strong>{rankedCount}</strong> ranked</span></div>
      </section>

      <section className="panel">
        <div className="editor">
          <div className="add-fields">
            <input id="personName" maxLength={200} value={personName} onChange={(event) => setPersonName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addPerson()} placeholder="Enter a person's name…" aria-label="Person name" />
            <button className="primary" type="button" onClick={addPerson}>＋ Add person</button>
            <div className="roster-actions">
              <button type="button" disabled={Boolean(loadingRoster)} onClick={() => loadRoster('both')}>
                {loadingRoster === 'both' ? 'Loading…' : 'Load Both'}
              </button>
              <button type="button" disabled={Boolean(loadingRoster)} onClick={() => loadRoster('boys')}>
                {loadingRoster === 'boys' ? 'Loading…' : 'Load Boys'}
              </button>
              <button type="button" disabled={Boolean(loadingRoster)} onClick={() => loadRoster('girls')}>
                {loadingRoster === 'girls' ? 'Loading…' : 'Load Girls'}
              </button>
            </div>
          </div>
        </div>

        <div className="tier-list">
          {TIERS.map((tier) => (
            <div className="tier" data-tier={tier.id} key={tier.id}
              onDragOver={(event) => { event.preventDefault(); document.querySelectorAll('.over').forEach((element) => element.classList.remove('over')); event.currentTarget.classList.add('over') }}
              onDrop={(event) => { event.preventDefault(); const id = event.dataTransfer.getData('text/plain'); if (id) setTier(id, tier.id) }}>
              <div className="tier-label" style={{ background: tier.color }}>{tier.label}<small>{tier.sub}</small></div>
              <div className="tier-content">
                {people.filter((person) => person.tier === tier.id).map((person) => (
                  <PersonCard key={person.id} person={person} onRemove={removePerson}
                    onPointerStart={(event, id) => {
                      if (event.pointerType === 'mouse') return
                      touchRef.current = { card: event.currentTarget, id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false }
                    }} />
                ))}
                {!people.some((person) => person.tier === tier.id) && <span className="empty">Drop people here</span>}
              </div>
            </div>
          ))}
        </div>

        <div className="subhead"><h3>Unranked people</h3><span>Drag these into a tier</span></div>
        <div className="unranked" data-tier="unranked"
          onDragOver={(event) => { event.preventDefault(); document.querySelectorAll('.over').forEach((element) => element.classList.remove('over')); event.currentTarget.classList.add('over') }}
          onDrop={(event) => { event.preventDefault(); const id = event.dataTransfer.getData('text/plain'); if (id) setTier(id, null) }}>
          {people.filter((person) => !person.tier).map((person) => (
            <PersonCard key={person.id} person={person} onRemove={removePerson}
              onPointerStart={(event, id) => {
                if (event.pointerType === 'mouse') return
                touchRef.current = { card: event.currentTarget, id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false }
              }} />
          ))}
          {!people.some((person) => !person.tier) && <span className="empty">New people will appear here.</span>}
        </div>

        <div className="submit-bar">
          <label><span>Who’s ranking the squad?</span><input id="studentName" value={studentName} maxLength={200} onChange={(event) => {
            submittedRef.current = false
            setStudentName(event.target.value)
          }} placeholder="Drop your name" /></label>
          <button className="primary" type="button" disabled={submitting} onClick={() => submitRanking(false)}>{submitting ? 'Submitting…' : 'Submit ranking'}</button>
        </div>
        <div className="hint">Tip: On desktop, drag a person between rows. On touch screens, press and hold a person, then drag it to a tier.</div>
      </section>
      <div className="footer">MateRank · Your list is saved automatically in this browser.</div>
      <div className={`toast${toast ? ' show' : ''}`}>{toast}</div>
    </main>
  )
}

