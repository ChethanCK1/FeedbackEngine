import { useEffect, useState } from "react"
import { getAdminResponses } from "../services/api"

function getSUSGrade(s) {
    if (s >= 90) return { grade: "A+", color: "#16a34a" }
    if (s >= 80) return { grade: "A",  color: "#16a34a" }
    if (s >= 70) return { grade: "B",  color: "#2563eb" }
    if (s >= 60) return { grade: "C",  color: "#d97706" }
    if (s >= 50) return { grade: "D",  color: "#ea580c" }
    return           { grade: "F",  color: "#dc2626" }
}
function getNPSCategory(s) {
    if (s >= 9) return { label: "Promoter",   color: "#16a34a" }
    if (s >= 7) return { label: "Passive",    color: "#d97706" }
    return           { label: "Detractor", color: "#dc2626" }
}
function formatDate(iso) {
    return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
}
function exportCSV(rows) {
    const h = ["#","Email","NPS","Type","SUS","Grade","Date"]
    const r = rows.map((r,i) => [i+1, r.email, r.nps_score, getNPSCategory(r.nps_score).label, Number(r.sus_score).toFixed(1), getSUSGrade(r.sus_score).grade, formatDate(r.created_at)])
    const csv = [h,...r].map(x => x.join(",")).join("\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([csv],{type:"text/csv"}))
    a.download = "feedback.csv"; a.click()
}

function LineChart({ data, color, maxVal }) {
    if (data.length < 2) return <p style={{ fontSize: "11px", color: "#9ca3af", padding: "16px 0" }}>Not enough data yet.</p>
    const W=100, H=48, p=4
    const pts = data.map((v,i) => `${p+(i/(data.length-1))*(W-p*2)},${H-p-(v/maxVal)*(H-p*2)}`)
    const area = `M${pts[0]} ${pts.slice(1).map(x=>`L${x}`).join(" ")} L${pts[pts.length-1].split(",")[0]},${H} L${pts[0].split(",")[0]},${H}Z`
    return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "60px" }}>
            <defs><linearGradient id={`g${color.replace("#","")}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".18"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
            <path d={area} fill={`url(#g${color.replace("#","")})`}/>
            <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            {data.map((_,i)=>{const x=p+(i/(data.length-1))*(W-p*2);const y=H-p-(data[i]/maxVal)*(H-p*2);return <circle key={i} cx={x} cy={y} r="1.8" fill={color}/>})}
        </svg>
    )
}

export default function AdminPage({ user, onLogout }) {
    const [responses, setResponses] = useState([])
    const [loading,   setLoading]   = useState(true)
    const [search,    setSearch]    = useState("")

    useEffect(() => {
        getAdminResponses().then(d => { setResponses(d.responses || []); setLoading(false) })
    }, [])

    const filtered   = responses.filter(r => r.email.toLowerCase().includes(search.toLowerCase()))
    const sorted     = [...responses].sort((a,b) => new Date(a.created_at)-new Date(b.created_at))
    const last10     = sorted.slice(-10)
    const avg        = (arr, key) => arr.length ? (arr.reduce((s,r)=>s+Number(r[key]),0)/arr.length).toFixed(1) : null
    const avgSUS     = avg(responses, "sus_score")
    const avgNPS     = avg(responses, "nps_score")
    const promoters  = responses.filter(r=>r.nps_score>=9).length
    const passives   = responses.filter(r=>r.nps_score>=7&&r.nps_score<9).length
    const detractors = responses.filter(r=>r.nps_score<7).length
    const promPct    = responses.length ? Math.round((promoters/responses.length)*100) : 0

    return (
        <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "'Inter',sans-serif" }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
                * { box-sizing: border-box; margin: 0; padding: 0; }
                @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
                .page-in { animation: fadeIn 0.35s ease forwards; }
                tr:hover td { background: #fafafa !important; }
                .si:focus { outline: none; border-color: #6366f1 !important; }
                .si::placeholder { color: #c4c9d4; }
                .cb:hover { border-color: #6366f1 !important; color: #6366f1 !important; }

                /* Responsive overrides */
                @media (max-width: 639px) {
                    .nav-email   { display: none !important; }
                    .page-wrap   { padding: 20px 12px !important; }
                    .stats-row   { gap: 8px !important; }
                    .stat-card   { min-width: calc(50% - 4px) !important; padding: 12px 14px !important; }
                    .charts-row  { flex-direction: column !important; }
                    .table-wrap  { font-size: 11px !important; }
                    .hide-mobile { display: none !important; }
                    .tb-toolbar  { flex-direction: column !important; align-items: flex-start !important; gap: 8px !important; }
                    .tb-actions  { width: 100% !important; }
                    .tb-actions input { width: 100% !important; }
                }
                @media (min-width: 640px) and (max-width: 1023px) {
                    .charts-row { flex-wrap: wrap !important; }
                    .chart-card { min-width: calc(50% - 8px) !important; }
                }
            `}</style>

            {/* Navbar */}
            <nav style={{ background: "white", borderBottom: "1px solid #f0f0f0", padding: "0 20px", height: "52px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                    <div style={{ width: "26px", height: "26px", background: "#6366f1", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px" }}>📋</div>
                    <span style={{ fontSize: "14px", fontWeight: "600", color: "#111827" }}>FeedbackIQ</span>
                    <span style={{ background: "#f5f3ff", color: "#6366f1", fontSize: "10px", fontWeight: "600", padding: "2px 8px", borderRadius: "99px", marginLeft: "4px", letterSpacing: "0.4px" }}>ADMIN</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span className="nav-email" style={{ fontSize: "12px", color: "#9ca3af" }}>{user.email}</span>
                    <button onClick={onLogout} style={{ background: "none", border: "1px solid #e5e7eb", borderRadius: "6px", padding: "4px 12px", fontSize: "12px", color: "#6b7280", cursor: "pointer", fontFamily: "'Inter',sans-serif" }}>Sign out</button>
                </div>
            </nav>

            <div className="page-in page-wrap" style={{ maxWidth: "1000px", margin: "0 auto", padding: "32px 20px" }}>

                {/* Title */}
                <div style={{ marginBottom: "24px" }}>
                    <h1 style={{ fontSize: "clamp(18px,4vw,22px)", fontWeight: "600", color: "#111827", letterSpacing: "-0.3px" }}>Responses</h1>
                    <p style={{ fontSize: "13px", color: "#9ca3af", marginTop: "4px" }}>Overview of all submitted feedback</p>
                </div>

                {/* Stat cards */}
                <div className="stats-row" style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "20px" }}>
                    {[
                        { label: "Total",     value: loading?"—":responses.length,        sub: "submissions",    color: "#111827" },
                        { label: "Avg SUS",   value: loading?"—":avgSUS??"—",             sub: avgSUS?getSUSGrade(Number(avgSUS)).grade:"—", color: avgSUS?getSUSGrade(Number(avgSUS)).color:"#9ca3af" },
                        { label: "Avg NPS",   value: loading?"—":avgNPS??"—",             sub: avgNPS?getNPSCategory(Number(avgNPS)).label:"—", color: avgNPS?getNPSCategory(Number(avgNPS)).color:"#9ca3af" },
                        { label: "Promoters", value: loading?"—":`${promPct}%`,           sub: `${promoters} of ${responses.length}`, color: "#16a34a" },
                    ].map(({ label, value, sub, color }) => (
                        <div key={label} className="stat-card" style={{ flex: "1 1 150px", background: "white", border: "1px solid #f0f0f0", borderRadius: "11px", padding: "14px 16px" }}>
                            <p style={{ fontSize: "10px", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: "6px" }}>{label}</p>
                            <p style={{ fontSize: "22px", fontWeight: "700", color, lineHeight: 1 }}>{value}</p>
                            <p style={{ fontSize: "11px", color: "#9ca3af", marginTop: "4px" }}>{sub}</p>
                        </div>
                    ))}
                </div>

                {/* Charts */}
                {!loading && responses.length > 1 && (
                    <div className="charts-row" style={{ display: "flex", gap: "12px", marginBottom: "20px", flexWrap: "wrap" }}>
                        <div className="chart-card" style={{ flex: "1 1 180px", background: "white", border: "1px solid #f0f0f0", borderRadius: "11px", padding: "14px 16px" }}>
                            <p style={{ fontSize: "10px", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: "8px" }}>SUS Trend</p>
                            <LineChart data={last10.map(r=>Number(r.sus_score))} color="#6366f1" maxVal={100}/>
                            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px" }}>
                                <span style={{ fontSize: "9px", color: "#d1d5db" }}>Oldest</span>
                                <span style={{ fontSize: "9px", color: "#d1d5db" }}>Latest</span>
                            </div>
                        </div>
                        <div className="chart-card" style={{ flex: "1 1 180px", background: "white", border: "1px solid #f0f0f0", borderRadius: "11px", padding: "14px 16px" }}>
                            <p style={{ fontSize: "10px", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: "8px" }}>NPS Trend</p>
                            <LineChart data={last10.map(r=>Number(r.nps_score))} color="#10b981" maxVal={10}/>
                            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px" }}>
                                <span style={{ fontSize: "9px", color: "#d1d5db" }}>Oldest</span>
                                <span style={{ fontSize: "9px", color: "#d1d5db" }}>Latest</span>
                            </div>
                        </div>
                        <div className="chart-card" style={{ flex: "1 1 160px", background: "white", border: "1px solid #f0f0f0", borderRadius: "11px", padding: "14px 16px" }}>
                            <p style={{ fontSize: "10px", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: "12px" }}>NPS Breakdown</p>
                            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                {[
                                    { label: "Promoters",  count: promoters,  color: "#16a34a" },
                                    { label: "Passives",   count: passives,   color: "#d97706" },
                                    { label: "Detractors", count: detractors, color: "#dc2626" },
                                ].map(({ label, count, color }) => (
                                    <div key={label}>
                                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
                                            <span style={{ fontSize: "11px", color: "#6b7280" }}>{label}</span>
                                            <span style={{ fontSize: "11px", fontWeight: "600", color }}>{count}</span>
                                        </div>
                                        <div style={{ background: "#f3f4f6", borderRadius: "99px", height: "3px" }}>
                                            <div style={{ width: `${responses.length?(count/responses.length)*100:0}%`, height: "3px", borderRadius: "99px", background: color, transition: "width 0.5s ease" }}/>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Table */}
                <div style={{ background: "white", border: "1px solid #f0f0f0", borderRadius: "11px", overflow: "hidden" }}>
                    <div className="tb-toolbar" style={{ padding: "12px 16px", borderBottom: "1px solid #f5f5f5", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
                        <p style={{ fontSize: "13px", fontWeight: "600", color: "#111827" }}>All Submissions</p>
                        <div className="tb-actions" style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                            <input className="si" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by email..." style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "7px", padding: "7px 11px", fontSize: "12px", color: "#111827", width: "190px", fontFamily: "'Inter',sans-serif", transition: "border-color 0.15s" }}/>
                            <button className="cb" onClick={()=>exportCSV(responses)} style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: "7px", padding: "7px 12px", fontSize: "12px", color: "#6b7280", cursor: "pointer", fontFamily: "'Inter',sans-serif", transition: "all 0.15s", whiteSpace: "nowrap" }}>↓ CSV</button>
                        </div>
                    </div>

                    {loading ? (
                        <p style={{ padding: "40px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading...</p>
                    ) : filtered.length === 0 ? (
                        <p style={{ padding: "40px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>{responses.length===0?"No submissions yet.":"No results found."}</p>
                    ) : (
                        <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                            <table className="table-wrap" style={{ width: "100%", borderCollapse: "collapse", minWidth: "500px" }}>
                                <thead>
                                <tr style={{ borderBottom: "1px solid #f5f5f5" }}>
                                    {["#","Email","NPS","Type","SUS","Grade","Date"].map((h,i) => (
                                        <th key={h} className={i===6?"hide-mobile":""} style={{ padding: "9px 14px", textAlign: "left", fontSize: "10px", fontWeight: "600", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.6px", whiteSpace: "nowrap" }}>{h}</th>
                                    ))}
                                </tr>
                                </thead>
                                <tbody>
                                {filtered.map((r,i) => {
                                    const sus = getSUSGrade(r.sus_score)
                                    const nps = getNPSCategory(r.nps_score)
                                    return (
                                        <tr key={r.id} style={{ borderBottom: "1px solid #f9f9f9", transition: "background 0.1s" }}>
                                            <td style={{ padding: "10px 14px", fontSize: "12px", color: "#9ca3af" }}>{i+1}</td>
                                            <td style={{ padding: "10px 14px", fontSize: "12px", color: "#111827", maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.email}</td>
                                            <td style={{ padding: "10px 14px" }}><span style={{ fontSize: "13px", fontWeight: "700", color: nps.color }}>{r.nps_score}</span></td>
                                            <td style={{ padding: "10px 14px" }}><span style={{ background: `${nps.color}14`, color: nps.color, fontSize: "10px", fontWeight: "600", padding: "3px 8px", borderRadius: "99px", whiteSpace: "nowrap" }}>{nps.label}</span></td>
                                            <td style={{ padding: "10px 14px" }}><span style={{ fontSize: "13px", fontWeight: "700", color: sus.color }}>{Number(r.sus_score).toFixed(1)}</span></td>
                                            <td style={{ padding: "10px 14px" }}><span style={{ background: `${sus.color}14`, color: sus.color, fontSize: "10px", fontWeight: "600", padding: "3px 8px", borderRadius: "99px" }}>{sus.grade}</span></td>
                                            <td className="hide-mobile" style={{ padding: "10px 14px", fontSize: "11px", color: "#9ca3af", whiteSpace: "nowrap" }}>{formatDate(r.created_at)}</td>
                                        </tr>
                                    )
                                })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}