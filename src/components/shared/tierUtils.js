export const TIERS = [
  { id: 'S', label: 'S', sub: 'Elite', color: '#f4c95d' },
  { id: 'A', label: 'A', sub: 'Great', color: '#70d6a0' },
  { id: 'B', label: 'B', sub: 'Good', color: '#77b7ed' },
  { id: 'C', label: 'C', sub: 'Average', color: '#b39be8' },
  { id: 'D', label: 'D', sub: 'Weak', color: '#f0a36f' },
  { id: 'F', label: 'F', sub: 'Bottom', color: '#ed7b86' },
]

export function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
}

export function getErrorMessage(error) {
  return error.code === 'FEATURE_DISABLED'
    ? 'Feature unavailable. Ask an admin to turn it on.'
    : error.message
}

export function createId(person) {
  return person.id || crypto.randomUUID?.() || `${person.name}-${Date.now()}`
}
