import { useState } from "react"
import LoginPage      from "./pages/ LoginPage.jsx"
import DashboardPage  from "./pages/Dashboardpage .jsx"
import AdminPage      from "./pages/ AdminPage.jsx"
import SuperAdminPage from "./pages/SuperAdminPage"

// sessionStorage is tab-isolated — each tab maintains its own login session
const store = sessionStorage

function getInitialUser() {
    const token     = store.getItem("token")
    const role      = store.getItem("role")
    const email     = store.getItem("email")
    const client_id = store.getItem("client_id")
    if (token && role) {
        return { token, role, email, client_id: client_id ? Number(client_id) : null }
    }
    return null
}

export default function App() {
    const [user, setUser] = useState(getInitialUser)

    const handleLogin = ({ token, role, email, client_id }) => {
        store.setItem("token",     token)
        store.setItem("role",      role)
        store.setItem("email",     email)
        store.setItem("client_id", client_id ?? "")
        setUser({ token, role, email, client_id: client_id ?? null })
    }

    const handleLogout = () => {
        store.clear()
        setUser(null)
    }

    if (!user) return <LoginPage onLogin={handleLogin} />
    if (user.role === "superadmin") return <SuperAdminPage user={user} onLogout={handleLogout} />
    if (user.role === "admin")      return <AdminPage      user={user} onLogout={handleLogout} />
    return <DashboardPage user={user} onLogout={handleLogout} />
}