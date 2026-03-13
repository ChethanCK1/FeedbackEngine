import { useEffect, useState } from "react"
import { getQuestions, submitFeedback } from "../services/api"

const NPS_LABELS = { 0:"😞",1:"😞",2:"😞",3:"😞",4:"😞",5:"😞",6:"😞",7:"😐",8:"😐",9:"😊",10:"😊" }

function getNPSCategory(score) {
    if (score >= 9) return { label: "Promoter", color: "#10b981", bg: "rgba(16,185,129,0.1)" }
    if (score >= 7) return { label: "Passive", color: "#f59e0b", bg: "rgba(245,158,11,0.1)" }
    return { label: "Detractor", color: "#ef4444", bg: "rgba(239,68,68,0.1)" }
}

function getSUSGrade(score) {
    if (score >= 90) return { grade: "A+", label: "Best Imaginable", color: "#10b981" }
    if (score >= 80) return { grade: "A", label: "Excellent", color: "#10b981" }
    if (score >= 70) return { grade: "B", label: "Good", color: "#3b82f6" }
    if (score >= 60) return { grade: "C", label: "Okay", color: "#f59e0b" }
    if (score >= 50) return { grade: "D", label: "Poor", color: "#f97316" }
    return { grade: "F", label: "Awful", color: "#ef4444" }
}

function calculateSUSPreview(susAnswers) {
    let total = 0
    susAnswers.forEach((value, index) => {
        if (index % 2 === 0) total += value - 1
        else total += 5 - value
    })
    return total * 2.5
}

const SUS_LABELS = ["Strongly\nDisagree", "Disagree", "Neutral", "Agree", "Strongly\nAgree"]

export default function FeedbackPage({ user, onLogout }) {
    const [questions, setQuestions] = useState([])
    const [answers, setAnswers] = useState({})
    const [npsScore, setNpsScore] = useState(null)
    const [submitted, setSubmitted] = useState(false)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [hoveredNPS, setHoveredNPS] = useState(null)

    useEffect(() => {
        getQuestions(1).then(data => {
            setQuestions(data.questions || [])
            setLoading(false)
        })
    }, [])

    const totalQuestions = questions.length + 1 // +1 for NPS
    const answeredCount = (npsScore !== null ? 1 : 0) + Object.keys(answers).length
    const progress = Math.round((answeredCount / totalQuestions) * 100)
    const allAnswered = npsScore !== null && Object.keys(answers).length === questions.length

    const handleSubmit = async () => {
        if (!allAnswered) return
        setSubmitting(true)
        const susAnswers = questions.map(q => ({
            question_id: q.id,
            value: answers[q.id]
        }))
        await submitFeedback({ answers: susAnswers, nps_score: npsScore, client_id: 1 })
        setSubmitting(false)
        setSubmitted(true)
    }

    if (submitted) {
        const susScore = calculateSUSPreview(questions.map(q => answers[q.id]))
        const susGrade = getSUSGrade(susScore)
        const npsInfo = getNPSCategory(npsScore)
        return (
            <div style={{
                minHeight: "100vh",
                background: "linear-gradient(135deg, #0f1117 0%, #1a1f2e 100%)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "'DM Sans', sans-serif", padding: "20px"
            }}>
                <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Syne:wght@700;800&display=swap'); @keyframes pop { 0%{transform:scale(0.8);opacity:0} 70%{transform:scale(1.05)} 100%{transform:scale(1);opacity:1} } .result-card{animation:pop 0.5s ease forwards;}`}</style>
                <div className="result-card" style={{
                    width: "100%", maxWidth: "480px",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "20px", padding: "48px 40px", textAlign: "center"
                }}>
                    <div style={{ fontSize: "56px", marginBottom: "16px" }}>🎉</div>
                    <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: "24px", color: "#e8eaf0", marginBottom: "8px" }}>Thank you!</h2>
                    <p style={{ color: "#6b7280", fontSize: "14px", marginBottom: "32px" }}>Your feedback has been recorded.</p>

                    <div style={{ display: "flex", gap: "16px", marginBottom: "32px" }}>
                        <div style={{ flex: 1, background: npsInfo.bg, border: `1px solid ${npsInfo.color}30`, borderRadius: "14px", padding: "20px" }}>
                            <p style={{ color: "#9ca3af", fontSize: "11px", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px" }}>NPS Score</p>
                            <p style={{ color: npsInfo.color, fontSize: "32px", fontWeight: "700", fontFamily: "'Syne',sans-serif" }}>{npsScore}</p>
                            <p style={{ color: npsInfo.color, fontSize: "12px", marginTop: "4px" }}>{npsInfo.label}</p>
                        </div>
                        <div style={{ flex: 1, background: `${susGrade.color}15`, border: `1px solid ${susGrade.color}30`, borderRadius: "14px", padding: "20px" }}>
                            <p style={{ color: "#9ca3af", fontSize: "11px", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px" }}>SUS Score</p>
                            <p style={{ color: susGrade.color, fontSize: "32px", fontWeight: "700", fontFamily: "'Syne',sans-serif" }}>{susScore.toFixed(0)}</p>
                            <p style={{ color: susGrade.color, fontSize: "12px", marginTop: "4px" }}>{susGrade.label}</p>
                        </div>
                    </div>

                    <button onClick={onLogout} style={{
                        background: "transparent", border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "10px", color: "#9ca3af", padding: "10px 24px",
                        fontSize: "13px", cursor: "pointer", fontFamily: "'DM Sans',sans-serif"
                    }}>Sign Out</button>
                </div>
            </div>
        )
    }

    return (
        <div style={{
            minHeight: "100vh",
            background: "linear-gradient(135deg, #0f1117 0%, #1a1f2e 100%)",
            fontFamily: "'DM Sans', sans-serif",
            padding: "24px 20px"
        }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Syne:wght@700;800&display=swap');
                * { box-sizing: border-box; margin: 0; padding: 0; }
                @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
                .q-card { animation: fadeUp 0.4s ease forwards; }
                .nps-btn:hover { transform: scale(1.1) !important; }
                .sus-btn:hover { border-color: #f59e0b !important; color: #f59e0b !important; }
                .submit-btn:hover:not(:disabled) { background: #d97706 !important; transform: translateY(-1px); }
            `}</style>

            {/* Header */}
            <div style={{ maxWidth: "680px", margin: "0 auto 32px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "32px", height: "32px", background: "linear-gradient(135deg,#f59e0b,#ef4444)", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px" }}>📊</div>
                    <span style={{ fontFamily: "'Syne',sans-serif", fontSize: "17px", fontWeight: "800", color: "#e8eaf0" }}>FeedbackIQ</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    <span style={{ color: "#6b7280", fontSize: "13px" }}>{user.email}</span>
                    <button onClick={onLogout} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "#9ca3af", padding: "6px 14px", fontSize: "12px", cursor: "pointer", fontFamily: "'DM Sans',sans-serif" }}>Sign out</button>
                </div>
            </div>

            <div style={{ maxWidth: "680px", margin: "0 auto" }}>
                {/* Progress */}
                <div style={{ marginBottom: "32px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                        <span style={{ color: "#9ca3af", fontSize: "13px" }}>Progress</span>
                        <span style={{ color: "#f59e0b", fontSize: "13px", fontWeight: "600" }}>{answeredCount} / {totalQuestions} answered</span>
                    </div>
                    <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: "99px", height: "6px" }}>
                        <div style={{ height: "6px", borderRadius: "99px", background: "linear-gradient(90deg,#f59e0b,#ef4444)", width: `${progress}%`, transition: "width 0.4s ease" }} />
                    </div>
                </div>

                {/* Title */}
                <div style={{ marginBottom: "32px" }}>
                    <h1 style={{ fontFamily: "'Syne',sans-serif", fontSize: "26px", fontWeight: "800", color: "#e8eaf0", marginBottom: "6px" }}>Share Your Feedback</h1>
                    <p style={{ color: "#6b7280", fontSize: "14px" }}>Your responses help us improve. All answers are anonymous.</p>
                </div>

                {loading ? (
                    <div style={{ textAlign: "center", padding: "60px", color: "#6b7280" }}>Loading questions...</div>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

                        {/* NPS QUESTION */}
                        <div className="q-card" style={{
                            background: "rgba(255,255,255,0.03)",
                            border: "1px solid rgba(255,255,255,0.08)",
                            borderRadius: "16px", padding: "28px",
                            borderLeft: npsScore !== null ? "3px solid #10b981" : "3px solid rgba(255,255,255,0.08)"
                        }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
                                <div style={{ flex: 1 }}>
                                    <span style={{ background: "rgba(245,158,11,0.15)", color: "#f59e0b", fontSize: "11px", fontWeight: "600", padding: "3px 10px", borderRadius: "99px", letterSpacing: "0.5px", textTransform: "uppercase" }}>NPS</span>
                                    <p style={{ color: "#e8eaf0", fontSize: "15px", fontWeight: "500", marginTop: "12px", lineHeight: "1.5" }}>
                                        How likely are you to recommend us to a friend or colleague?
                                    </p>
                                </div>
                                {npsScore !== null && <span style={{ fontSize: "22px", marginLeft: "12px" }}>{NPS_LABELS[npsScore]}</span>}
                            </div>

                            {/* 0-10 buttons */}
                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "10px" }}>
                                {Array.from({ length: 11 }, (_, i) => i).map(num => {
                                    const isSelected = npsScore === num
                                    const hovered = hoveredNPS === num
                                    let color = num <= 6 ? "#ef4444" : num <= 8 ? "#f59e0b" : "#10b981"
                                    return (
                                        <button
                                            key={num}
                                            className="nps-btn"
                                            onClick={() => setNpsScore(num)}
                                            onMouseEnter={() => setHoveredNPS(num)}
                                            onMouseLeave={() => setHoveredNPS(null)}
                                            style={{
                                                width: "44px", height: "44px",
                                                borderRadius: "10px", border: `2px solid ${isSelected ? color : "rgba(255,255,255,0.08)"}`,
                                                background: isSelected ? `${color}20` : hovered ? "rgba(255,255,255,0.05)" : "transparent",
                                                color: isSelected ? color : "#9ca3af",
                                                fontSize: "14px", fontWeight: "600",
                                                cursor: "pointer", transition: "all 0.15s",
                                                fontFamily: "'DM Sans',sans-serif"
                                            }}
                                        >
                                            {num}
                                        </button>
                                    )
                                })}
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                                <span style={{ color: "#ef4444", fontSize: "11px" }}>Not likely</span>
                                <span style={{ color: "#10b981", fontSize: "11px" }}>Extremely likely</span>
                            </div>
                            {npsScore !== null && (
                                <div style={{ marginTop: "12px", display: "inline-flex", alignItems: "center", gap: "6px", background: getNPSCategory(npsScore).bg, border: `1px solid ${getNPSCategory(npsScore).color}30`, borderRadius: "8px", padding: "6px 12px" }}>
                                    <span style={{ color: getNPSCategory(npsScore).color, fontSize: "12px", fontWeight: "600" }}>{getNPSCategory(npsScore).label}</span>
                                </div>
                            )}
                        </div>

                        {/* DIVIDER */}
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "4px 0" }}>
                            <div style={{ flex: 1, height: "1px", background: "rgba(255,255,255,0.06)" }} />
                            <span style={{ color: "#4b5563", fontSize: "11px", textTransform: "uppercase", letterSpacing: "1.5px", whiteSpace: "nowrap" }}>Usability Scale</span>
                            <div style={{ flex: 1, height: "1px", background: "rgba(255,255,255,0.06)" }} />
                        </div>

                        {/* SUS QUESTIONS */}
                        {questions.map((q, index) => {
                            const selected = answers[q.id]
                            return (
                                <div key={q.id} className="q-card" style={{
                                    background: "rgba(255,255,255,0.03)",
                                    border: "1px solid rgba(255,255,255,0.08)",
                                    borderRadius: "16px", padding: "28px",
                                    borderLeft: selected ? "3px solid #3b82f6" : "3px solid rgba(255,255,255,0.08)",
                                    animationDelay: `${index * 0.04}s`
                                }}>
                                    <div style={{ marginBottom: "20px" }}>
                                        <span style={{ background: "rgba(59,130,246,0.12)", color: "#60a5fa", fontSize: "11px", fontWeight: "600", padding: "3px 10px", borderRadius: "99px", letterSpacing: "0.5px" }}>Q{index + 1}</span>
                                        <p style={{ color: "#e8eaf0", fontSize: "15px", fontWeight: "500", marginTop: "12px", lineHeight: "1.5" }}>{q.question_text}</p>
                                    </div>

                                    {/* 1-5 spectrum */}
                                    <div style={{ display: "flex", gap: "8px" }}>
                                        {[1, 2, 3, 4, 5].map(num => {
                                            const isSelected = selected === num
                                            return (
                                                <button
                                                    key={num}
                                                    className="sus-btn"
                                                    onClick={() => setAnswers(prev => ({ ...prev, [q.id]: num }))}
                                                    style={{
                                                        flex: 1, padding: "12px 4px",
                                                        borderRadius: "10px",
                                                        border: `2px solid ${isSelected ? "#f59e0b" : "rgba(255,255,255,0.08)"}`,
                                                        background: isSelected ? "rgba(245,158,11,0.12)" : "transparent",
                                                        color: isSelected ? "#f59e0b" : "#6b7280",
                                                        fontSize: "16px", fontWeight: "700",
                                                        cursor: "pointer", transition: "all 0.15s",
                                                        fontFamily: "'DM Sans',sans-serif",
                                                        display: "flex", flexDirection: "column",
                                                        alignItems: "center", gap: "4px"
                                                    }}
                                                >
                                                    <span>{num}</span>
                                                    <span style={{ fontSize: "9px", fontWeight: "400", lineHeight: "1.2", textAlign: "center", whiteSpace: "pre-line" }}>{SUS_LABELS[num - 1]}</span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            )
                        })}

                        {/* SUBMIT */}
                        <div style={{ paddingBottom: "40px" }}>
                            <button
                                className="submit-btn"
                                onClick={handleSubmit}
                                disabled={!allAnswered || submitting}
                                style={{
                                    width: "100%", padding: "16px",
                                    background: allAnswered ? "#f59e0b" : "rgba(255,255,255,0.05)",
                                    border: "none", borderRadius: "12px",
                                    color: allAnswered ? "#0f1117" : "#4b5563",
                                    fontSize: "15px", fontWeight: "600",
                                    cursor: allAnswered ? "pointer" : "not-allowed",
                                    transition: "all 0.2s",
                                    fontFamily: "'DM Sans',sans-serif"
                                }}
                            >
                                {submitting ? "Submitting..." : allAnswered ? "Submit Feedback →" : `${totalQuestions - answeredCount} question${totalQuestions - answeredCount !== 1 ? "s" : ""} remaining`}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}