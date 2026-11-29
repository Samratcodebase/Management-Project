const DEFAULT_API_BASE_URL = 'https://api.samrat.info'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '')

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}/api${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...options.headers,
    },
  })

  const body = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const message = body?.error?.message || `Request failed (${response.status})`
    const error = new Error(message)
    error.code = body?.error?.code
    error.status = response.status
    error.details = body?.error?.details
    throw error
  }
  return body?.data
}

function buildQuery(filters = {}) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, value)
  })
  const query = params.toString()
  return query ? `?${query}` : ''
}

export const api = {
  health: () => request('/health'),
  getRoster: (group) => request(`/rosters/${encodeURIComponent(group)}`),
  listRankings: () => request('/rankings'),
  getRanking: (id) => request(`/rankings/${encodeURIComponent(id)}`),
  submitRanking: (submission) =>
    request('/submissions', {
      method: 'POST',
      body: JSON.stringify(submission),
    }),
  adminLogin: (email, password) =>
    request('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  getAdminDashboardOverview: (token, filters = {}) =>
    request(`/admin/dashboard/overview${buildQuery(filters)}`, { token }),
  getAdminPeopleAnalytics: (token, filters = {}) =>
    request(`/admin/dashboard/people${buildQuery(filters)}`, { token }),
  getAdminSubmissions: (token, filters = {}) =>
    request(`/admin/submissions${buildQuery(filters)}`, { token }),
  exportAdminSubmissions: async (token, filters = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/admin/submissions/export.csv${buildQuery(filters)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) {
      const body = await response.json().catch(() => null)
      const error = new Error(body?.error?.message || `Request failed (${response.status})`)
      error.code = body?.error?.code
      error.status = response.status
      error.details = body?.error?.details
      throw error
    }
    return response.blob()
  },
  deleteSubmission: (token, id) =>
    request(`/admin/submissions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    }),
  getAdminFeatures: (token) => request('/admin/features', { token }),
  getAdminRosters: (token) => request('/admin/rosters', { token }),
  addRosterPerson: (token, group, name) =>
    request(`/admin/rosters/${encodeURIComponent(group)}/people`, {
      method: 'POST',
      token,
      body: JSON.stringify({ name }),
    }),
  deleteRosterPerson: (token, group, personId) =>
    request(`/admin/rosters/${encodeURIComponent(group)}/people/${encodeURIComponent(personId)}`, {
      method: 'DELETE',
      token,
    }),
  updateAdminFeature: (token, key, enabled) =>
    request(`/admin/features/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ enabled }),
    }),
  createRanking: (token, ranking) =>
    request('/rankings', {
      method: 'POST',
      token,
      body: JSON.stringify(ranking),
    }),
  updateRanking: (token, id, ranking) =>
    request(`/rankings/${encodeURIComponent(id)}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(ranking),
    }),
  deleteRanking: (token, id) =>
    request(`/rankings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    }),
}
