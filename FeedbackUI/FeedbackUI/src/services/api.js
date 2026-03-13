const BASE = 'http://localhost:5000/api'

const token   = () => sessionStorage.getItem('token')
const headers = () => ({
    'Content-Type':  'application/json',
    'Authorization': `Bearer ${token()}`
})

// ── Auth ──────────────────────────────────────────────────────────
export async function login(email, password) {
    const r = await fetch(`${BASE}/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    })
    return r.json()
}

export async function register(email, password, invite_token = null) {
    const r = await fetch(`${BASE}/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, invite_token })
    })
    return r.json()
}

export async function validateInvite(token) {
    const r = await fetch(`${BASE}/auth/validate-invite/${token}`)
    return r.json()
}

// ── Survey ────────────────────────────────────────────────────────
export async function getQuestions(clientId) {
    const r = await fetch(`${BASE}/survey/questions/${clientId}`, { headers: headers() })
    return r.json()
}

// ── Feedback ──────────────────────────────────────────────────────
export async function submitFeedback(data) {
    const r = await fetch(`${BASE}/feedback/submit`, {
        method: 'POST', headers: headers(),
        body: JSON.stringify(data)
    })
    return r.json()
}

// ── Admin ─────────────────────────────────────────────────────────
export async function getAdminResponses() {
    const r = await fetch(`${BASE}/admin/responses`, { headers: headers() })
    return r.json()
}

// ── Super Admin ───────────────────────────────────────────────────
export async function getSuperAdminOverview() {
    const r = await fetch(`${BASE}/superadmin/overview`, { headers: headers() })
    return r.json()
}

export async function getAllClients() {
    const r = await fetch(`${BASE}/superadmin/clients`, { headers: headers() })
    return r.json()
}

export async function createClient(data) {
    const r = await fetch(`${BASE}/superadmin/clients`, {
        method: 'POST', headers: headers(),
        body: JSON.stringify(data)
    })
    return r.json()
}

export async function deleteClient(clientId) {
    const r = await fetch(`${BASE}/superadmin/clients/${clientId}`, {
        method: 'DELETE', headers: headers()
    })
    return r.json()
}

export async function getClientResponses(clientId) {
    const r = await fetch(`${BASE}/superadmin/clients/${clientId}/responses`, { headers: headers() })
    return r.json()
}

export async function createClientUser(clientId, data) {
    const r = await fetch(`${BASE}/superadmin/clients/${clientId}/users`, {
        method: 'POST', headers: headers(),
        body: JSON.stringify(data)
    })
    return r.json()
}

export async function regenerateInvite(clientId) {
    const r = await fetch(`${BASE}/superadmin/clients/${clientId}/regenerate-invite`, {
        method: 'POST', headers: headers()
    })
    return r.json()
}