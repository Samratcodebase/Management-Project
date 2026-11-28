import { useEffect, useRef, useState } from 'react'
import './App.css'

const TIERS = [
  { id: 'S', label: 'S', sub: 'Elite', color: '#f4c95d' },
  { id: 'A', label: 'A', sub: 'Great', color: '#70d6a0' },
  { id: 'B', label: 'B', sub: 'Good', color: '#77b7ed' },
  { id: 'C', label: 'C', sub: 'Average', color: '#b39be8' },
  { id: 'D', label: 'D', sub: 'Weak', color: '#f0a36f' },
  { id: 'F', label: 'F', sub: 'Bottom', color: '#ed7b86' },

]

const BOYS = [
  'Veer',
  'Soumyarup',
  'Debayan',
  'Marrof',
  'Navo',
  'Samrat',
  'Asif',
  'Swatik',
  'Biswarup',
  'Devendra',
  'Rayan',
  'Suraj',
  'Vivek',
  'Harjit',
  'pritam',
  'kanai',
  'Debojyoti',
  'Krishna',
  'Rehan',
  'Rohit',
  'kshitij',
  'Rajarshi',
  'Dipanjan',
  'Anshu ( CS )',
  'Abhinav',
  'Ankit',
  'Rony',
]

const GIRLS = [
  'Shreya',
  'Koyel',
  'Sheuli',
  'Srija',
  'Aajabithi',
  'Trishna',
  'Anjali',
  'Sagnika',
  'Pallavi',
  'Sreyoshi',
  'Nilanjana',
  'Tanvi',
]

const STORAGE_KEY = 'tierforge-v1'

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

function createId() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())
}

function loadSavedList() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    return data
      ? {
          title: data.title || 'My People Ranking',
          people: Array.isArray(data.people) ? data.people : [],
        }
      : { title: 'My People Ranking', people: [] }
  } catch {
    return { title: 'My People Ranking', people: [] }
  }
}

function PersonCard({ person, onRemove, onPointerStart }) {
  return (
    <div
      className="person"
      draggable
      data-person={person.id}
      title="Drag to move"
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', person.id)
        event.dataTransfer.effectAllowed = 'move'
        const card = event.currentTarget
        requestAnimationFrame(() => card.classList.add('dragging'))
      }}
      onDragEnd={(event) => {
        event.currentTarget.classList.remove('dragging')
        document.querySelectorAll('.over').forEach((element) => element.classList.remove('over'))
      }}
      onPointerDown={(event) => onPointerStart(event, person.id)}
    >
      <button
        className="remove-person"
        type="button"
        aria-label={`Remove ${person.name}`}
        onClick={() => onRemove(person.id)}
      >
        ×
      </button>
      <div className="avatar">
        {person.image ? (
          <img src={person.image} alt="" onError={(event) => event.currentTarget.remove()} />
        ) : (
          initials(person.name)
        )}
      </div>
      <div className="person-name">{person.name}</div>
    </div>
  )
}

function App() {
  const [initialState] = useState(loadSavedList)
  const [title, setTitle] = useState(initialState.title)
  const [people, setPeople] = useState(initialState.people)
  const [personName, setPersonName] = useState('')
  const [personImage, setPersonImage] = useState('')
  const [toastMessage, setToastMessage] = useState('')
  const touchRef = useRef({ card: null, id: null, pointerId: null, startX: 0, startY: 0, moved: false })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ title, people }))
  }, [title, people])

  useEffect(() => {
    if (!toastMessage) return undefined
    const timeout = window.setTimeout(() => setToastMessage(''), 1800)
    return () => window.clearTimeout(timeout)
  }, [toastMessage])

  useEffect(() => {
    const handlePointerMove = (event) => {
      const touch = touchRef.current
      if (!touch.card || event.pointerId !== touch.pointerId) return
      if (Math.hypot(event.clientX - touch.startX, event.clientY - touch.startY) > 9) {
        touch.moved = true
        touch.card.classList.add('dragging')
        const under = document.elementFromPoint(event.clientX, event.clientY)
        const target = under?.closest('[data-tier]')
        document.querySelectorAll('.over').forEach((element) => {
          element.classList.toggle('over', element === target)
        })
      }
    }

    const handlePointerUp = (event) => {
      const touch = touchRef.current
      if (!touch.card || event.pointerId !== touch.pointerId) return
      if (touch.moved) {
        const under = document.elementFromPoint(event.clientX, event.clientY)
        const target = under?.closest('[data-tier]')
        if (target) {
          const tier = target.dataset.tier === 'unranked' ? null : target.dataset.tier
          setPeople((current) =>
            current.map((person) => (person.id === touch.id ? { ...person, tier } : person)),
          )
        }
      }
      document.querySelectorAll('.over,.dragging').forEach((element) =>
        element.classList.remove('over', 'dragging'),
      )
      touchRef.current = { card: null, id: null, pointerId: null, startX: 0, startY: 0, moved: false }
    }

    document.addEventListener('pointermove', handlePointerMove)
    document.addEventListener('pointerup', handlePointerUp)
    return () => {
      document.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('pointerup', handlePointerUp)
    }
  }, [])

  const showToast = (message) => setToastMessage(message)

  const addPerson = () => {
    const name = personName.trim()
    if (!name) {
      document.querySelector('#personName')?.focus()
      return
    }
    setPeople((current) => [
      ...current,
      { id: createId(), name, image: personImage.trim(), tier: null },
    ])
    setPersonName('')
    setPersonImage('')
  }

  const loadPeople = (preset, otherPreset, label) => {
    setPeople((current) => {
      const presetNames = new Set(preset.map((name) => name.trim().toLowerCase()))
      const otherNames = new Set(otherPreset.map((name) => name.trim().toLowerCase()))
      const remainingPeople = current
        .filter((person) => !otherNames.has(person.name.trim().toLowerCase()))
        .map((person) =>
          presetNames.has(person.name.trim().toLowerCase()) ? { ...person, tier: null } : person,
        )
      const existingNames = new Set(remainingPeople.map((person) => person.name.trim().toLowerCase()))
      return [
        ...remainingPeople,
        ...preset
          .filter((name) => !existingNames.has(name.trim().toLowerCase()))
          .map((name) => ({ id: createId(), name, image: '', tier: null })),
      ]
    })
    showToast(`${label} loaded to Unranked`)
  }

  const handleDrop = (event, tier) => {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain')
    if (id) {
      setPeople((current) =>
        current.map((person) => (person.id === id ? { ...person, tier } : person)),
      )
    }
  }

  const handlePointerStart = (event, personId) => {
    if (event.pointerType === 'mouse') return
    touchRef.current = {
      card: event.currentTarget,
      id: personId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    }
  }

  const resetList = () => {
    if (!window.confirm('Move everyone back to Unranked?')) return
    setPeople((current) => current.map((person) => ({ ...person, tier: null })))
    showToast('Everyone moved to Unranked')
  }

  const shareList = async () => {
    const payload = {
      title,
      tiers: TIERS.map((tier) => ({
        tier: tier.id,
        people: people.filter((person) => person.tier === tier.id).map((person) => person.name),
      })),
      unranked: people.filter((person) => !person.tier).map((person) => person.name),
    }
    const text = JSON.stringify(payload, null, 2)
    try {
      await navigator.clipboard.writeText(text)
      showToast('Ranking data copied to clipboard')
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = text
      document.body.append(textarea)
      textarea.select()
      document.execCommand('copy')
      textarea.remove()
      showToast('Ranking data copied')
    }
  }

  const rankedCount = people.filter((person) => person.tier).length

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <div className="logo">T</div>
          <div>
            <div className="eyebrow">Build your ranking</div>
            <h1>MateRank</h1>
          </div>
        </div>
        <div className="top-actions">
          <button className="ghost" type="button" onClick={resetList}>Reset list</button>
          <button type="button" onClick={() => window.print()}>Export PNG</button>
          <button className="primary" type="button" onClick={shareList}>Share / Copy</button>
        </div>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow">Your tier list</div>
          <h2>
            <input
              className="list-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-label="Tier list title"
            />
          </h2>
          <p>Add people, then drag them into the tier where they belong.</p>
        </div>
        <div className="stats">
          <span><strong>{people.length}</strong> people</span>
          <span><strong>{rankedCount}</strong> ranked</span>
        </div>
      </section>

      <section className="panel">
        <div className="editor">
          <div className="add-fields">
            <input
              id="personName"
              maxLength={32}
              value={personName}
              onChange={(event) => setPersonName(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && addPerson()}
              placeholder="Enter a person's name…"
              aria-label="Person name"
            />
            <input
              type="url"
              value={personImage}
              onChange={(event) => setPersonImage(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && addPerson()}
              placeholder="Optional image URL (https://…)"
              aria-label="Optional image URL"
            />
          </div>
          <div className="editor-actions">
            <button className="primary" type="button" onClick={addPerson}>＋ Add person</button>
            <button type="button" onClick={() => loadPeople(BOYS, GIRLS, 'Boys')}>Load Boys</button>
            <button type="button" onClick={() => loadPeople(GIRLS, BOYS, 'Girls')}>Load Girls</button>
            <button type="button" onClick={() => loadPeople([...BOYS, ...GIRLS], [], 'Everyone')}>Load Both</button>
          </div>
        </div>

        <div className="tier-list">
          {TIERS.map((tier) => {
            const tierPeople = people.filter((person) => person.tier === tier.id)
            return (
              <div
                className="tier"
                data-tier={tier.id}
                key={tier.id}
                onDragOver={(event) => {
                  event.preventDefault()
                  document.querySelectorAll('.over').forEach((element) => element.classList.remove('over'))
                  event.currentTarget.classList.add('over')
                }}
                onDrop={(event) => handleDrop(event, tier.id)}
              >
                <div className="tier-label" style={{ background: tier.color }}>
                  {tier.label}<small>{tier.sub}</small>
                </div>
                <div className="tier-content">
                  {tierPeople.length ? tierPeople.map((person) => (
                    <PersonCard
                      key={person.id}
                      person={person}
                      onRemove={(id) => setPeople((current) => current.filter((item) => item.id !== id))}
                      onPointerStart={handlePointerStart}
                    />
                  )) : <span className="empty">Drop people here</span>}
                </div>
              </div>
            )
          })}
        </div>

        <div className="subhead">
          <h3>Unranked people</h3>
          <span>Drag these into a tier</span>
        </div>
        <div
          className="unranked"
          data-tier="unranked"
          onDragOver={(event) => {
            event.preventDefault()
            document.querySelectorAll('.over').forEach((element) => element.classList.remove('over'))
            event.currentTarget.classList.add('over')
          }}
          onDrop={(event) => handleDrop(event, null)}
        >
          {people.filter((person) => !person.tier).length
            ? people.filter((person) => !person.tier).map((person) => (
                <PersonCard
                  key={person.id}
                  person={person}
                  onRemove={(id) => setPeople((current) => current.filter((item) => item.id !== id))}
                  onPointerStart={handlePointerStart}
                />
              ))
            : <span className="empty">New people will appear here.</span>}
        </div>
        <div className="hint">Tip: On desktop, drag a person between rows. On touch screens, press and hold a person, then drag it to a tier.</div>
      </section>
      <div className="footer">MateRank · Your list is saved automatically in this browser.</div>
      <div className={`toast${toastMessage ? ' show' : ''}`}>{toastMessage}</div>
    </div>
  )
}

export default App
