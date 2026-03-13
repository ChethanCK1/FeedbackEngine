import { useEffect, useState } from "react"
import { getQuestions, submitFeedback } from "../services/api"

const SUS_LABELS = ["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"]

function getNPSCategory(s) {
    if (s >= 9) return { label: "Promoter",   color: "#16a34a" }
    if (s >= 7) return { label: "Passive",    color: "#d97706" }
    return           { label: "Detractor", color: "#dc2626" }
}
function getSUSGrade(s) {
    if (s >= 90) return { label: "Best Imaginable", color: "#16a34a" }
    if (s >= 80) return { label: "Excellent",        color: "#16a34a" }
    if (s >= 70) return { label: "Good",             color: "#2563eb" }
    if (s >= 60) return { label: "Okay",             color: "#d97706" }
    if (s >= 50) return { label: "Poor",             color: "#ea580c" }
    return           { label: "Awful",            color: "#dc2626" }
}
function calcSUS(answers, questions) {
    let t = 0
    questions.forEach((q, i) => {
        const v = answers[q.id]; if (!v) return
        t += i % 2 === 0 ? v - 1 : 5 - v
    })
    return t * 2.5
}

// ── Widget ─────────────────────────────────────────────────────────
function FeedbackWidget({ onClose, onDone, isMobile, user }) {
    const [questions, setQuestions] = useState([])
    const [answers,   setAnswers]   = useState({})
    const [nps,       setNps]       = useState(null)
    const [step,      setStep]      = useState("nps")   // nps | sus | done
    const [idx,       setIdx]       = useState(0)
    const [loading,   setLoading]   = useState(true)
    const [saving,    setSaving]    = useState(false)

    useEffect(() => {
        getQuestions(user.client_id).then(d => { setQuestions(d.questions || []); setLoading(false) })
    }, [])

    const total   = questions.length + 1
    const current = step === "nps" ? 1 : idx + 2
    const pct     = Math.round((current / total) * 100)
    const curQ    = questions[idx]
    const isLast  = idx === questions.length - 1

    const handleSUS = async (val) => {
        const upd = { ...answers, [curQ.id]: val }
        setAnswers(upd)
        if (isLast) {
            setSaving(true)
            await submitFeedback({
                answers: questions.map(q => ({ question_id: q.id, value: upd[q.id] })),
                nps_score: nps, client_id: user.client_id
            })
            setSaving(false); setStep("done"); onDone && onDone()
        } else {
            setTimeout(() => setIdx(i => i + 1), 260)
        }
    }

    const susScore = step === "done" ? calcSUS(answers, questions) : null

    const widgetStyle = isMobile ? {
        // Mobile: fixed full-width bar from bottom
        position: "fixed", bottom: 0, left: 0, right: 0,
        maxHeight: "82vh",
        borderRadius: "16px 16px 0 0",
        boxShadow: "0 -8px 32px rgba(0,0,0,0.12)"
    } : {
        // Desktop: floating card bottom-right
        position: "fixed", bottom: "24px", right: "24px",
        width: "320px", maxHeight: "520px",
        borderRadius: "16px",
        boxShadow: "0 12px 40px rgba(0,0,0,0.11)"
    }

    return (
        <>
            <style>{`
                @keyframes slideUp   { from{transform:translateY(100%);opacity:0} to{transform:translateY(0);opacity:1} }
                @keyframes popUp     { from{transform:translateY(14px) scale(0.97);opacity:0} to{transform:translateY(0) scale(1);opacity:1} }
                @keyframes qSlide    { from{opacity:0;transform:translateY(5px)} to{opacity:1;transform:translateY(0)} }
                .w-mobile { animation: slideUp 0.32s cubic-bezier(0.22,1,0.36,1) forwards; }
                .w-desk   { animation: popUp  0.28s cubic-bezier(0.22,1,0.36,1) forwards; }
                .q-in     { animation: qSlide 0.22s ease forwards; }
                .nps-n:hover  { background: #eff6ff !important; border-color: #6366f1 !important; color: #4f46e5 !important; }
                .sus-r:hover  { border-color: #6366f1 !important; background: #f5f3ff !important; }
                .next-b:hover:not(:disabled) { background: #4f46e5 !important; }
                .cls-x:hover  { background: #f3f4f6 !important; }
            `}</style>

            {/* Mobile backdrop */}
            {isMobile && <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.2)", zIndex: 999 }} />}

            <div className={isMobile ? "w-mobile" : "w-desk"} style={{
                background: "white", border: "1px solid #efefef",
                fontFamily: "'Inter',sans-serif", zIndex: 1000,
                display: "flex", flexDirection: "column", overflow: "hidden",
                ...widgetStyle
            }}>
                {/* Header */}
                <div style={{ padding: "13px 14px", borderBottom: "1px solid #f5f5f5", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{ width: "26px", height: "26px", background: "#6366f1", borderRadius: "7px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px" }}>📋</div>
                        <div>
                            <p style={{ fontSize: "12px", fontWeight: "600", color: "#111827", lineHeight: 1.2 }}>Quick Feedback</p>
                            {step !== "done" && <p style={{ fontSize: "10px", color: "#9ca3af", marginTop: "1px" }}>{current} of {total}</p>}
                        </div>
                    </div>
                    <button className="cls-x" onClick={onClose} style={{ background: "none", border: "none", width: "26px", height: "26px", borderRadius: "6px", cursor: "pointer", color: "#9ca3af", fontSize: "15px", display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.15s" }}>✕</button>
                </div>

                {/* Progress */}
                {step !== "done" && (
                    <div style={{ height: "2px", background: "#f3f4f6", flexShrink: 0 }}>
                        <div style={{ height: "2px", background: "#6366f1", width: `${pct}%`, transition: "width 0.4s ease" }} />
                    </div>
                )}

                {/* Scrollable body */}
                <div style={{ flex: 1, overflowY: "auto", padding: "16px", WebkitOverflowScrolling: "touch" }}>
                    {loading ? (
                        <p style={{ textAlign: "center", color: "#9ca3af", fontSize: "12px", padding: "24px 0" }}>Loading...</p>

                    ) : step === "done" ? (
                        <div className="q-in" style={{ textAlign: "center", padding: "8px 0" }}>
                            <div style={{ fontSize: "34px", marginBottom: "10px" }}>🎉</div>
                            <p style={{ fontSize: "14px", fontWeight: "600", color: "#111827", marginBottom: "4px" }}>Thank you!</p>
                            <p style={{ fontSize: "12px", color: "#9ca3af", marginBottom: "20px", lineHeight: 1.6 }}>Your feedback has been recorded.</p>
                            <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
                                {[
                                    { label: "NPS", value: nps, ...getNPSCategory(nps) },
                                    { label: "SUS", value: susScore?.toFixed(0), ...getSUSGrade(susScore) }
                                ].map(({ label, value, color }) => (
                                    <div key={label} style={{ flex: 1, background: "#f9fafb", borderRadius: "9px", padding: "12px 8px", textAlign: "center" }}>
                                        <p style={{ fontSize: "9px", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: "4px" }}>{label}</p>
                                        <p style={{ fontSize: "20px", fontWeight: "700", color }}>{value}</p>
                                    </div>
                                ))}
                            </div>
                            <button onClick={onClose} style={{ width: "100%", padding: "9px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontSize: "12px", color: "#6b7280", cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Close</button>
                        </div>

                    ) : step === "nps" ? (
                        <div className="q-in">
                            <p style={{ fontSize: "13px", fontWeight: "500", color: "#111827", lineHeight: 1.65, marginBottom: "16px" }}>
                                How likely are you to recommend us to a friend or colleague?
                            </p>
                            <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", marginBottom: "7px" }}>
                                {Array.from({ length: 11 }, (_, i) => i).map(num => {
                                    const sel = nps === num
                                    const c = num <= 6 ? "#ef4444" : num <= 8 ? "#f59e0b" : "#10b981"
                                    return (
                                        <button key={num} className="nps-n" onClick={() => setNps(num)} style={{
                                            width: "38px", height: "34px", borderRadius: "7px",
                                            border: `1.5px solid ${sel ? c : "#e5e7eb"}`,
                                            background: sel ? `${c}14` : "white",
                                            color: sel ? c : "#374151",
                                            fontSize: "12px", fontWeight: sel ? "600" : "400",
                                            cursor: "pointer", transition: "all 0.12s",
                                            fontFamily: "'Inter',sans-serif"
                                        }}>{num}</button>
                                    )
                                })}
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
                                <span style={{ fontSize: "10px", color: "#ef4444" }}>Not likely</span>
                                <span style={{ fontSize: "10px", color: "#10b981" }}>Extremely likely</span>
                            </div>
                            {/*{nps !== null && (*/}
                            {/*    <div style={{ background: "#f9fafb", borderRadius: "7px", padding: "6px 10px", marginBottom: "12px", display: "flex", justifyContent: "space-between" }}>*/}
                            {/*        <span style={{ fontSize: "11px", color: "#6b7280" }}>Score: {nps}</span>*/}
                            {/*        <span style={{ fontSize: "11px", fontWeight: "500", color: getNPSCategory(nps).color }}>{getNPSCategory(nps).label}</span>*/}
                            {/*    </div>*/}
                            {/*)}*/}
                            <button className="next-b" onClick={() => nps !== null && setStep("sus")} disabled={nps === null} style={{
                                width: "100%", padding: "10px",
                                background: nps !== null ? "#6366f1" : "#f3f4f6",
                                border: "none", borderRadius: "8px",
                                color: nps !== null ? "white" : "#9ca3af",
                                fontSize: "13px", fontWeight: "500",
                                cursor: nps !== null ? "pointer" : "not-allowed",
                                transition: "all 0.2s", fontFamily: "'Inter',sans-serif"
                            }}>Next →</button>
                        </div>

                    ) : (
                        <div key={idx} className="q-in">
                            <p style={{ fontSize: "13px", fontWeight: "500", color: "#111827", lineHeight: 1.65, marginBottom: "14px" }}>{curQ?.question_text}</p>
                            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                {[1, 2, 3, 4, 5].map(num => (
                                    <button key={num} className="sus-r" onClick={() => !saving && handleSUS(num)} disabled={saving} style={{
                                        display: "flex", alignItems: "center", gap: "10px",
                                        padding: "10px 11px", border: "1.5px solid #e5e7eb",
                                        borderRadius: "8px", background: "white",
                                        cursor: saving ? "wait" : "pointer",
                                        transition: "all 0.12s", fontFamily: "'Inter',sans-serif"
                                    }}>
                                        <span style={{ width: "20px", height: "20px", borderRadius: "5px", background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "600", color: "#374151", flexShrink: 0 }}>{num}</span>
                                        <span style={{ fontSize: "12px", color: "#374151" }}>{SUS_LABELS[num - 1]}</span>
                                    </button>
                                ))}
                            </div>
                            {saving && <p style={{ fontSize: "11px", color: "#9ca3af", textAlign: "center", marginTop: "10px" }}>Saving...</p>}
                        </div>
                    )}
                </div>
            </div>
        </>
    )
}

// ── Dashboard ──────────────────────────────────────────────────────
export default function DashboardPage({ user, onLogout }) {
    const [widgetOpen, setWidgetOpen] = useState(false)
    const [done,       setDone]       = useState(false)
    const [isMobile,   setIsMobile]   = useState(window.innerWidth < 640)

    useEffect(() => {
        const t = setTimeout(() => setWidgetOpen(true), 800)
        const onResize = () => setIsMobile(window.innerWidth < 640)
        window.addEventListener("resize", onResize)
        return () => { clearTimeout(t); window.removeEventListener("resize", onResize) }
    }, [])

    const firstName = user.email.split("@")[0]
    const hour      = new Date().getHours()
    const greeting  = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"

    return (
        <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "'Inter',sans-serif" }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
                * { box-sizing: border-box; margin: 0; padding: 0; }
                @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
                .page-in { animation: fadeIn 0.35s ease forwards; }
                @media (max-width: 639px) {
                    .nav-email { display: none !important; }
                    .page-pad  { padding: 28px 16px !important; }
                    .cards-row { flex-direction: column !important; }
                }
            `}</style>

            {/* Navbar */}
            <nav style={{ background: "white", borderBottom: "1px solid #f0f0f0", padding: "0 20px", height: "52px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                    <div style={{ width: "26px", height: "26px", background: "#6366f1", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px" }}>📋</div>
                    <span style={{ fontSize: "14px", fontWeight: "600", color: "#111827" }}>FeedbackIQ</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span className="nav-email" style={{ fontSize: "12px", color: "#9ca3af" }}>{user.email}</span>
                    <button onClick={onLogout} style={{ background: "none", border: "1px solid #e5e7eb", borderRadius: "6px", padding: "4px 12px", fontSize: "12px", color: "#6b7280", cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Sign out</button>
                </div>
            </nav>

            {/* Body */}
            <div className="page-in page-pad" style={{ maxWidth: "680px", margin: "0 auto", padding: "44px 20px" }}>
                <p style={{ fontSize: "12px", color: "#9ca3af", marginBottom: "5px" }}>{greeting}</p>
                <h1 style={{ fontSize: "clamp(20px, 5vw, 26px)", fontWeight: "600", color: "#111827", letterSpacing: "-0.3px", marginBottom: "10px" }}>
                    Welcome back, {firstName} 👋
                </h1>
                <p style={{ fontSize: "14px", color: "#6b7280", lineHeight: "1.7", maxWidth: "460px", marginBottom: "32px" }}>
                    We value your experience. A short feedback form has appeared — it only takes a moment.
                </p>


                {done && (
                    <div style={{ marginTop: "24px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", padding: "14px 16px", display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ fontSize: "16px" }}>✅</span>
                        <div>
                            <p style={{ fontSize: "13px", fontWeight: "600", color: "#15803d" }}>Feedback submitted</p>
                            <p style={{ fontSize: "11px", color: "#4ade80" }}>Thank you — your input makes a real difference.</p>
                        </div>
                    </div>
                )}
            </div>

            {widgetOpen && (
                <FeedbackWidget
                    user={user}
                    isMobile={isMobile}
                    onClose={() => setWidgetOpen(false)}
                    onDone={() => { setDone(true); setWidgetOpen(false) }}
                />
            )}
        </div>
    )
}