import { useState } from "react"
import { login, register } from "../services/api"

export default function LoginPage({ onLogin }) {
    const [mode, setMode] = useState("login")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    const handleSubmit = async () => {
        setError("")
        if (!email || !password) return setError("Please fill in all fields.")
        setLoading(true)
        const data = await (mode === "login" ? login : register)(email, password)
        setLoading(false)
        if (!data.success) return setError(data.error || "Something went wrong.")
        onLogin({ token: data.token, role: data.role, email, client_id: data.client_id })
    }

    return (
        <div style={{ minHeight: "100vh", background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", fontFamily: "'Inter',sans-serif" }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
                * { box-sizing: border-box; margin: 0; padding: 0; }
                @keyframes fadeIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
                .card { animation: fadeIn 0.35s ease forwards; }
                .field:focus { outline: none; border-color: #6366f1 !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
                .field::placeholder { color: #c4c9d4; }
                input:-webkit-autofill { -webkit-box-shadow: 0 0 0 30px white inset !important; }
                .tab-btn { background: none; border: none; border-bottom: 2px solid transparent; padding: 8px 0; font-size: 14px; cursor: pointer; font-family: 'Inter',sans-serif; color: #9ca3af; font-weight: 500; transition: all 0.2s; }
                .tab-active { border-bottom: 2px solid #6366f1 !important; color: #6366f1 !important; }
                .sub-btn:hover:not(:disabled) { background: #4f46e5 !important; }
                @media (min-width: 640px) {
                    .login-inner { flex-direction: row !important; max-width: 780px !important; border-radius: 16px !important; overflow: hidden; box-shadow: 0 8px 32px rgba(0,0,0,0.08); }
                    .brand-panel { display: flex !important; }
                    .form-panel { padding: 48px 40px !important; }
                }
            `}</style>

            <div className="card login-inner" style={{ width: "100%", maxWidth: "420px", display: "flex", flexDirection: "column", background: "white", borderRadius: "14px", boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}>

                {/* Brand panel — hidden on mobile, shown on desktop */}
                <div className="brand-panel" style={{
                    display: "none",
                    flexDirection: "column", justifyContent: "center",
                    padding: "48px 36px",
                    background: "#6366f1",
                    minWidth: "240px"
                }}>
                    <div style={{ width: "36px", height: "36px", background: "rgba(255,255,255,0.2)", borderRadius: "9px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", marginBottom: "20px" }}>📋</div>
                    <h2 style={{ fontSize: "18px", fontWeight: "600", color: "white", marginBottom: "8px", lineHeight: 1.3 }}>FeedbackIQ</h2>
                    <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "13px", lineHeight: 1.7, marginBottom: "28px" }}>Help us understand your experience.</p>
                    {["Quick 2-minute survey", "Your feedback stays private", "Directly shapes improvements"].map(t => (
                        <div key={t} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                            <span style={{ color: "rgba(255,255,255,0.6)", fontSize: "10px" }}>✦</span>
                            <span style={{ color: "rgba(255,255,255,0.8)", fontSize: "12px" }}>{t}</span>
                        </div>
                    ))}
                </div>

                {/* Form panel */}
                <div className="form-panel" style={{ flex: 1, padding: "32px 24px" }}>
                    {/* Mobile logo */}
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "24px" }} className="mobile-logo">
                        <div style={{ width: "30px", height: "30px", background: "#6366f1", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px" }}>📋</div>
                        <span style={{ fontSize: "15px", fontWeight: "600", color: "#111827" }}>FeedbackIQ</span>
                    </div>

                    <h2 style={{ fontSize: "18px", fontWeight: "600", color: "#111827", marginBottom: "4px" }}>
                        {mode === "login" ? "Welcome back" : "Create account"}
                    </h2>
                    <p style={{ color: "#9ca3af", fontSize: "13px", marginBottom: "24px" }}>
                        {mode === "login" ? "Sign in to continue" : "Get started in seconds"}
                    </p>

                    <div style={{ display: "flex", gap: "20px", marginBottom: "24px", borderBottom: "1px solid #f0f0f0" }}>
                        {["login", "register"].map(m => (
                            <button key={m} className={`tab-btn${mode === m ? " tab-active" : ""}`} onClick={() => { setMode(m); setError("") }}>
                                {m === "login" ? "Sign in" : "Register"}
                            </button>
                        ))}
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "18px" }}>
                        {[
                            { label: "Email address", type: "email", value: email, set: setEmail, ph: "you@example.com" },
                            { label: "Password", type: "password", value: password, set: setPassword, ph: "••••••••" },
                        ].map(({ label, type, value, set, ph }) => (
                            <div key={label}>
                                <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: "#374151", marginBottom: "6px" }}>{label}</label>
                                <input className="field" type={type} value={value} placeholder={ph}
                                       onChange={e => set(e.target.value)}
                                       onKeyDown={e => e.key === "Enter" && handleSubmit()}
                                       style={{ width: "100%", padding: "10px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", fontSize: "14px", color: "#111827", background: "white", transition: "all 0.2s", fontFamily: "'Inter',sans-serif" }}
                                />
                            </div>
                        ))}
                    </div>

                    {error && (
                        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "9px 12px", color: "#dc2626", fontSize: "13px", marginBottom: "14px" }}>
                            {error}
                        </div>
                    )}

                    <button className="sub-btn" onClick={handleSubmit} disabled={loading} style={{
                        width: "100%", padding: "11px", background: "#6366f1", border: "none",
                        borderRadius: "8px", color: "white", fontSize: "14px", fontWeight: "500",
                        cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1,
                        transition: "all 0.2s", fontFamily: "'Inter',sans-serif"
                    }}>
                        {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
                    </button>
                </div>
            </div>
        </div>
    )
}