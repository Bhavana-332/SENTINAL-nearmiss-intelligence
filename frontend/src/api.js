const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

async function request(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.detail || `Request failed (${response.status})`)
  return data
}

export const api = {
  health: () => request('/health'),
  dashboard: () => request('/api/dashboard'),
  incidents: () => request('/api/incidents'),
  createIncident: body => request('/api/incidents', { method: 'POST', body: JSON.stringify(body) }),
  investigate: body => request('/api/investigate', { method: 'POST', body: JSON.stringify(body) }),
  setupMemory: () => request('/api/setup-memory', { method: 'POST' }),
  actions: () => request('/api/actions'),
  createAction: body => request('/api/actions', { method: 'POST', body: JSON.stringify(body) }),
  recordImplementation: (id, body) => request(`/api/actions/${encodeURIComponent(id)}/implementation`, { method: 'POST', body: JSON.stringify(body) }),
  verifyImplementation: (id, body) => request(`/api/actions/${encodeURIComponent(id)}/verification`, { method: 'POST', body: JSON.stringify(body) }),
  recordOutcome: (id, body) => request(`/api/actions/${encodeURIComponent(id)}/outcome`, { method: 'POST', body: JSON.stringify(body) }),
  analytics: () => request('/api/analytics')
}
