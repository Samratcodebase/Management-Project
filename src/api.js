export async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    credentials: 'same-origin',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const body = await response.text()
  let data

  if (body) {
    try {
      data = JSON.parse(body)
    } catch {
      if (response.ok) throw new Error('The server returned an invalid response')
    }
  }

  if (!response.ok) {
    throw new Error(data?.error || body || `Request failed (${response.status})`)
  }

  return data || {}
}
