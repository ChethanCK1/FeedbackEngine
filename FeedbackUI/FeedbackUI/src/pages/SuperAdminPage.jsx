import { useEffect, useState } from "react"
import {
    getAllClients, createClient, deleteClient,
    getClientResponses, getSuperAdminOverview, createClientUser
} from "../services/api"

function getSUSGrade(s) {
    if (!s) return { grade: "—", color: "#9ca3af" }
    s = Number(s)
    if (s >= 90) return { grade: "A+", color: "#16a34a" }
    if (s >= 80) return { grade: "A",  color: "#16a34a" }
    if (s >= 70) return { grade: "B",  color: "#2563eb" }
    if (s >= 60) return { grade: "C",  color: "#d97706" }
    if (s >= 50) return { grade: "D",  color: "#ea580c" }
    return           { grade: "F",  color: "#dc2626" }
}
function getNPSCategory(s) {
    if (s === null || s === undefined) return { label: "—", color: "#9ca3af" }
    s = Number(s)
    if (s >= 9) return { label: "Promoter",   color: "#16a34a" }
    if (s >= 7) return { label: "Passive",    color: "#d97706" }
    return           { label: "Detractor", color: "#dc2626" }
}
function formatDate(iso) {
    return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
}
function exportCSV(rows, filename) {
    const h = ["#","Email","NPS","Type","SUS","Grade","Date"]
    const r = rows.map((r,i)=>[i+1,r.email,r.nps_score,getNPSCategory(r.nps_score).label,Number(r.sus_score).toFixed(1),getSUSGrade(r.sus_score).grade,formatDate(r.created_at)])
    const csv=[h,...r].map(x=>x.join(",")).join("\n")
    const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"})); a.download=filename; a.click()
}

function Modal({ title, onClose, children }) {
    return (
        <>
            <div onClick={onClose} style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.25)",zIndex:2000 }} />
            <div style={{ position:"fixed",top:"50%",left:"50%",transform:"translate(-50%,-50%)",background:"white",borderRadius:"14px",padding:"28px 24px",width:"min(440px,92vw)",zIndex:2001,boxShadow:"0 20px 60px rgba(0,0,0,0.15)",fontFamily:"'Inter',sans-serif" }}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"20px" }}>
                    <p style={{ fontSize:"15px",fontWeight:"600",color:"#111827" }}>{title}</p>
                    <button onClick={onClose} style={{ background:"none",border:"none",fontSize:"18px",color:"#9ca3af",cursor:"pointer" }}>✕</button>
                </div>
                {children}
            </div>
        </>
    )
}

function Field({ label, type="text", value, onChange, placeholder }) {
    return (
        <div style={{ marginBottom:"14px" }}>
            <label style={{ display:"block",fontSize:"12px",fontWeight:"500",color:"#374151",marginBottom:"5px" }}>{label}</label>
            <input type={type} value={value} placeholder={placeholder} onChange={e=>onChange(e.target.value)}
                   style={{ width:"100%",padding:"9px 11px",border:"1px solid #e5e7eb",borderRadius:"8px",fontSize:"13px",color:"#111827",fontFamily:"'Inter',sans-serif",outline:"none" }} />
        </div>
    )
}

function ClientDrawer({ client, onClose }) {
    const [responses, setResponses] = useState([])
    const [loading,   setLoading]   = useState(true)
    const [tab,       setTab]       = useState("responses")
    const [form,      setForm]      = useState({ email:"", password:"", role:"user" })
    const [msg,       setMsg]       = useState("")
    const [saving,    setSaving]    = useState(false)

    useEffect(() => {
        getClientResponses(client.id).then(d => { setResponses(d.responses||[]); setLoading(false) })
    }, [client.id])

    const avgSUS = responses.length ? (responses.reduce((s,r)=>s+Number(r.sus_score),0)/responses.length).toFixed(1) : null
    const avgNPS = responses.length ? (responses.reduce((s,r)=>s+Number(r.nps_score),0)/responses.length).toFixed(1) : null

    const handleAddUser = async () => {
        if (!form.email || !form.password) return setMsg("Fill in all fields.")
        setSaving(true); setMsg("")
        const d = await createClientUser(client.id, form)
        setSaving(false)
        if (d.success) { setMsg("✅ User added successfully."); setForm({ email:"", password:"", role:"user" }) }
        else setMsg("❌ " + (d.error || "Failed"))
    }

    return (
        <>
            <div onClick={onClose} style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.2)",zIndex:1500 }} />
            <div style={{ position:"fixed",top:0,right:0,bottom:0,width:"min(480px,100vw)",background:"white",boxShadow:"-8px 0 32px rgba(0,0,0,0.1)",zIndex:1501,display:"flex",flexDirection:"column",fontFamily:"'Inter',sans-serif" }}>

                <div style={{ padding:"20px",borderBottom:"1px solid #f0f0f0",flexShrink:0 }}>
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start" }}>
                        <div>
                            <p style={{ fontSize:"15px",fontWeight:"600",color:"#111827" }}>{client.name}</p>
                            <p style={{ fontSize:"12px",color:"#9ca3af",marginTop:"2px" }}>{client.email}</p>
                        </div>
                        <button onClick={onClose} style={{ background:"none",border:"none",fontSize:"18px",color:"#9ca3af",cursor:"pointer" }}>✕</button>
                    </div>

                    <div style={{ display:"flex",gap:"8px",marginTop:"14px",flexWrap:"wrap" }}>
                        {[
                            { label:"Responses", value: responses.length, color:"#111827" },
                            { label:"Avg SUS",   value: avgSUS ?? "—",    color: avgSUS ? getSUSGrade(Number(avgSUS)).color : "#9ca3af" },
                            { label:"Avg NPS",   value: avgNPS ?? "—",    color: avgNPS ? getNPSCategory(Number(avgNPS)).color : "#9ca3af" },
                        ].map(({ label, value, color }) => (
                            <div key={label} style={{ background:"#f9fafb",borderRadius:"9px",padding:"10px 14px",minWidth:"88px" }}>
                                <p style={{ fontSize:"9px",color:"#9ca3af",textTransform:"uppercase",letterSpacing:"0.5px" }}>{label}</p>
                                <p style={{ fontSize:"18px",fontWeight:"700",color,marginTop:"2px" }}>{value}</p>
                            </div>
                        ))}
                    </div>

                    <div style={{ display:"flex",gap:"16px",marginTop:"16px",alignItems:"center" }}>
                        {[["responses","Responses"],["adduser","Add User"]].map(([k,l]) => (
                            <button key={k} onClick={()=>setTab(k)} style={{ background:"none",border:"none",borderBottom:`2px solid ${tab===k?"#6366f1":"transparent"}`,color:tab===k?"#6366f1":"#9ca3af",fontSize:"13px",fontWeight:"500",padding:"4px 0",cursor:"pointer",fontFamily:"'Inter',sans-serif",transition:"all 0.15s" }}>{l}</button>
                        ))}
                        {responses.length > 0 && (
                            <button onClick={()=>exportCSV(responses,`${client.name.replace(/\s+/g,"_")}_responses.csv`)} style={{ marginLeft:"auto",background:"none",border:"1px solid #e5e7eb",borderRadius:"6px",padding:"3px 10px",fontSize:"11px",color:"#6b7280",cursor:"pointer",fontFamily:"'Inter',sans-serif" }}>↓ CSV</button>
                        )}
                    </div>
                </div>

                <div style={{ flex:1,padding:"16px 20px",overflowY:"auto",WebkitOverflowScrolling:"touch" }}>
                    {tab === "responses" ? (
                        loading
                            ? <p style={{ color:"#9ca3af",fontSize:"13px",textAlign:"center",padding:"30px 0" }}>Loading...</p>
                            : responses.length === 0
                                ? <p style={{ color:"#9ca3af",fontSize:"13px",textAlign:"center",padding:"30px 0" }}>No responses yet.</p>
                                : (
                                    <div style={{ overflowX:"auto" }}>
                                        <table style={{ width:"100%",borderCollapse:"collapse",minWidth:"360px" }}>
                                            <thead>
                                            <tr style={{ borderBottom:"1px solid #f0f0f0" }}>
                                                {["Email","NPS","SUS","Date"].map(h=>(
                                                    <th key={h} style={{ padding:"8px 10px",textAlign:"left",fontSize:"10px",fontWeight:"600",color:"#9ca3af",textTransform:"uppercase",letterSpacing:"0.5px" }}>{h}</th>
                                                ))}
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {responses.map(r => {
                                                const sus=getSUSGrade(r.sus_score); const nps=getNPSCategory(r.nps_score)
                                                return (
                                                    <tr key={r.id} style={{ borderBottom:"1px solid #f9f9f9" }}>
                                                        <td style={{ padding:"9px 10px",fontSize:"12px",color:"#111827",maxWidth:"130px",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{r.email}</td>
                                                        <td style={{ padding:"9px 10px" }}><span style={{ fontSize:"13px",fontWeight:"700",color:nps.color }}>{r.nps_score}</span></td>
                                                        <td style={{ padding:"9px 10px" }}><span style={{ fontSize:"13px",fontWeight:"700",color:sus.color }}>{Number(r.sus_score).toFixed(1)}</span></td>
                                                        <td style={{ padding:"9px 10px",fontSize:"11px",color:"#9ca3af",whiteSpace:"nowrap" }}>{formatDate(r.created_at)}</td>
                                                    </tr>
                                                )
                                            })}
                                            </tbody>
                                        </table>
                                    </div>
                                )
                    ) : (
                        <div>
                            <p style={{ fontSize:"12px",color:"#9ca3af",marginBottom:"16px",lineHeight:1.6 }}>Add a user or admin to <strong style={{ color:"#111827" }}>{client.name}</strong>.</p>
                            <Field label="Email"    type="email"    value={form.email}    onChange={v=>setForm(f=>({...f,email:v}))}    placeholder="user@example.com" />
                            <Field label="Password" type="password" value={form.password} onChange={v=>setForm(f=>({...f,password:v}))} placeholder="••••••••" />
                            <div style={{ marginBottom:"16px" }}>
                                <label style={{ display:"block",fontSize:"12px",fontWeight:"500",color:"#374151",marginBottom:"5px" }}>Role</label>
                                <select value={form.role} onChange={e=>setForm(f=>({...f,role:e.target.value}))} style={{ width:"100%",padding:"9px 11px",border:"1px solid #e5e7eb",borderRadius:"8px",fontSize:"13px",color:"#111827",fontFamily:"'Inter',sans-serif",background:"white" }}>
                                    <option value="user">User</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>
                            {msg && <p style={{ fontSize:"12px",color:msg.startsWith("✅")?"#16a34a":"#dc2626",marginBottom:"12px" }}>{msg}</p>}
                            <button onClick={handleAddUser} disabled={saving} style={{ width:"100%",padding:"10px",background:"#6366f1",border:"none",borderRadius:"8px",color:"white",fontSize:"13px",fontWeight:"500",cursor:saving?"not-allowed":"pointer",opacity:saving?0.7:1,fontFamily:"'Inter',sans-serif" }}>
                                {saving ? "Adding..." : "Add User"}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>
    )
}

// ── Main ───────────────────────────────────────────────────────────
export default function SuperAdminPage({ user, onLogout }) {
    const [clients,        setClients]        = useState([])
    const [overview,       setOverview]       = useState(null)
    const [loading,        setLoading]        = useState(true)
    const [selectedClient, setSelectedClient] = useState(null)
    const [showCreate,     setShowCreate]     = useState(false)
    const [deleting,       setDeleting]       = useState(null)
    const [search,         setSearch]         = useState("")
    const [form,     setForm]     = useState({ name:"", email:"", admin_email:"", admin_password:"" })
    const [formErr,  setFormErr]  = useState("")
    const [formSaving,setFormSaving] = useState(false)

    const load = async () => {
        const [c, o] = await Promise.all([getAllClients(), getSuperAdminOverview()])
        setClients(c.clients || [])
        setOverview(o.overview || null)
        setLoading(false)
    }
    useEffect(() => { load() }, [])

    const handleCreate = async () => {
        if (!form.name || !form.email || !form.admin_email || !form.admin_password)
            return setFormErr("All fields are required.")
        setFormSaving(true); setFormErr("")
        const d = await createClient(form)
        setFormSaving(false)
        if (d.success) { setShowCreate(false); setForm({ name:"", email:"", admin_email:"", admin_password:"" }); load() }
        else setFormErr(d.error || "Failed to create client.")
    }

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this client and ALL their data? This cannot be undone.")) return
        setDeleting(id)
        await deleteClient(id)
        setDeleting(null)
        load()
    }

    const filtered = clients.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase())
    )

    return (
        <div style={{ minHeight:"100vh", background:"#f8fafc", fontFamily:"'Inter',sans-serif" }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
                * { box-sizing:border-box; margin:0; padding:0; }
                @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
                .page-in { animation:fadeIn 0.35s ease forwards; }
                .c-row:hover { background:#fafafa !important; }
                .c-row:hover .row-act { opacity:1 !important; }
                .row-act { opacity:0; transition:opacity 0.15s; }
                @media (max-width:639px) {
                    .nav-email { display:none !important; }
                    .page-wrap { padding:20px 12px !important; }
                    .s-row     { gap:8px !important; }
                    .s-card    { min-width:calc(50% - 4px) !important; padding:11px !important; }
                    .row-act   { opacity:1 !important; }
                    .hide-sm   { display:none !important; }
                }
            `}</style>

            {/* Navbar */}
            <nav style={{ background:"white",borderBottom:"1px solid #f0f0f0",padding:"0 20px",height:"52px",display:"flex",alignItems:"center",justifyContent:"space-between" }}>
                <div style={{ display:"flex",alignItems:"center",gap:"7px" }}>
                    <div style={{ width:"26px",height:"26px",background:"#6366f1",borderRadius:"6px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"12px" }}>📋</div>
                    <span style={{ fontSize:"14px",fontWeight:"600",color:"#111827" }}>FeedbackIQ</span>
                    <span style={{ background:"#fef3c7",color:"#92400e",fontSize:"10px",fontWeight:"600",padding:"2px 8px",borderRadius:"99px",marginLeft:"4px",letterSpacing:"0.4px" }}>SUPER ADMIN</span>
                </div>
                <div style={{ display:"flex",alignItems:"center",gap:"12px" }}>
                    <span className="nav-email" style={{ fontSize:"12px",color:"#9ca3af" }}>{user.email}</span>
                    <button onClick={onLogout} style={{ background:"none",border:"1px solid #e5e7eb",borderRadius:"6px",padding:"4px 12px",fontSize:"12px",color:"#6b7280",cursor:"pointer",fontFamily:"'Inter',sans-serif" }}>Sign out</button>
                </div>
            </nav>

            <div className="page-in page-wrap" style={{ maxWidth:"1000px",margin:"0 auto",padding:"32px 20px" }}>

                <div style={{ marginBottom:"24px" }}>
                    <h1 style={{ fontSize:"clamp(18px,4vw,22px)",fontWeight:"600",color:"#111827",letterSpacing:"-0.3px" }}>All Customers</h1>
                    <p style={{ fontSize:"13px",color:"#9ca3af",marginTop:"4px" }}>Manage clients, view responses, and add users</p>
                </div>

                {/* Overview cards */}
                {overview && (
                    <div className="s-row" style={{ display:"flex",gap:"12px",flexWrap:"wrap",marginBottom:"24px" }}>
                        {[
                            { label:"Clients",   value: overview.total_clients   || 0,  color:"#111827" },
                            { label:"Users",     value: overview.total_users     || 0,  color:"#111827" },
                            { label:"Responses", value: overview.total_responses || 0,  color:"#111827" },
                            { label:"Avg SUS",   value: overview.avg_sus  ?? "—",       color: overview.avg_sus  ? getSUSGrade(Number(overview.avg_sus)).color        : "#9ca3af" },
                            { label:"Avg NPS",   value: overview.avg_nps  ?? "—",       color: overview.avg_nps  ? getNPSCategory(Number(overview.avg_nps)).color     : "#9ca3af" },
                        ].map(({ label, value, color }) => (
                            <div key={label} className="s-card" style={{ flex:"1 1 120px",background:"white",border:"1px solid #f0f0f0",borderRadius:"11px",padding:"14px 16px" }}>
                                <p style={{ fontSize:"10px",color:"#9ca3af",textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:"5px" }}>{label}</p>
                                <p style={{ fontSize:"22px",fontWeight:"700",color,lineHeight:1 }}>{value}</p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Clients table */}
                <div style={{ background:"white",border:"1px solid #f0f0f0",borderRadius:"11px",overflow:"hidden" }}>
                    <div style={{ padding:"12px 16px",borderBottom:"1px solid #f5f5f5",display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",flexWrap:"wrap" }}>
                        <p style={{ fontSize:"13px",fontWeight:"600",color:"#111827" }}>Clients</p>
                        <div style={{ display:"flex",gap:"8px",flexWrap:"wrap" }}>
                            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search clients..."
                                   style={{ background:"#f9fafb",border:"1px solid #e5e7eb",borderRadius:"7px",padding:"7px 11px",fontSize:"12px",color:"#111827",width:"180px",fontFamily:"'Inter',sans-serif" }} />
                            <button onClick={()=>setShowCreate(true)} style={{ background:"#6366f1",border:"none",borderRadius:"7px",padding:"7px 14px",fontSize:"12px",color:"white",fontWeight:"500",cursor:"pointer",fontFamily:"'Inter',sans-serif",whiteSpace:"nowrap" }}>
                                + New Client
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <p style={{ padding:"40px",textAlign:"center",color:"#9ca3af",fontSize:"13px" }}>Loading...</p>
                    ) : filtered.length === 0 ? (
                        <p style={{ padding:"40px",textAlign:"center",color:"#9ca3af",fontSize:"13px" }}>
                            {clients.length === 0 ? "No clients yet. Create your first one." : "No results."}
                        </p>
                    ) : (
                        <div style={{ overflowX:"auto",WebkitOverflowScrolling:"touch" }}>
                            <table style={{ width:"100%",borderCollapse:"collapse",minWidth:"480px" }}>
                                <thead>
                                <tr style={{ borderBottom:"1px solid #f5f5f5" }}>
                                    {["Client","Email","Users","Responses","Avg SUS","Avg NPS","Since",""].map((h,i)=>(
                                        <th key={i} className={i===1||i===6?"hide-sm":""} style={{ padding:"9px 14px",textAlign:"left",fontSize:"10px",fontWeight:"600",color:"#9ca3af",textTransform:"uppercase",letterSpacing:"0.5px",whiteSpace:"nowrap" }}>{h}</th>
                                    ))}
                                </tr>
                                </thead>
                                <tbody>
                                {filtered.map(c => {
                                    const sus=getSUSGrade(c.avg_sus); const nps=getNPSCategory(c.avg_nps)
                                    return (
                                        <tr key={c.id} className="c-row" style={{ borderBottom:"1px solid #f9f9f9",cursor:"pointer",transition:"background 0.1s" }} onClick={()=>setSelectedClient(c)}>
                                            <td style={{ padding:"11px 14px" }}>
                                                <div style={{ display:"flex",alignItems:"center",gap:"9px" }}>
                                                    <div style={{ width:"30px",height:"30px",borderRadius:"8px",background:"#f0f0ff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"13px",fontWeight:"600",color:"#6366f1",flexShrink:0 }}>
                                                        {c.name[0].toUpperCase()}
                                                    </div>
                                                    <span style={{ fontSize:"13px",fontWeight:"500",color:"#111827" }}>{c.name}</span>
                                                </div>
                                            </td>
                                            <td className="hide-sm" style={{ padding:"11px 14px",fontSize:"12px",color:"#6b7280",maxWidth:"160px",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{c.email}</td>
                                            <td style={{ padding:"11px 14px",fontSize:"13px",color:"#111827" }}>{c.user_count}</td>
                                            <td style={{ padding:"11px 14px",fontSize:"13px",color:"#111827" }}>{c.response_count}</td>
                                            <td style={{ padding:"11px 14px" }}>{c.avg_sus ? <span style={{ fontSize:"13px",fontWeight:"600",color:sus.color }}>{Number(c.avg_sus).toFixed(1)}</span> : <span style={{ color:"#d1d5db" }}>—</span>}</td>
                                            <td style={{ padding:"11px 14px" }}>{c.avg_nps ? <span style={{ fontSize:"13px",fontWeight:"600",color:nps.color }}>{Number(c.avg_nps).toFixed(1)}</span> : <span style={{ color:"#d1d5db" }}>—</span>}</td>
                                            <td className="hide-sm" style={{ padding:"11px 14px",fontSize:"11px",color:"#9ca3af",whiteSpace:"nowrap" }}>{formatDate(c.created_at)}</td>
                                            <td style={{ padding:"11px 14px" }} onClick={e=>e.stopPropagation()}>
                                                <div className="row-act" style={{ display:"flex",gap:"6px" }}>
                                                    <button onClick={()=>setSelectedClient(c)} style={{ background:"none",border:"1px solid #e5e7eb",borderRadius:"6px",padding:"4px 9px",fontSize:"11px",color:"#6b7280",cursor:"pointer",fontFamily:"'Inter',sans-serif" }}>View</button>
                                                    <button onClick={()=>handleDelete(c.id)} disabled={deleting===c.id} style={{ background:"none",border:"1px solid #fecaca",borderRadius:"6px",padding:"4px 9px",fontSize:"11px",color:"#dc2626",cursor:"pointer",fontFamily:"'Inter',sans-serif" }}>
                                                        {deleting===c.id ? "..." : "Del"}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Create Client Modal */}
            {showCreate && (
                <Modal title="New Client" onClose={()=>{ setShowCreate(false); setFormErr("") }}>
                    <p style={{ fontSize:"12px",color:"#9ca3af",marginBottom:"16px",lineHeight:1.6 }}>Creates the client and their admin account in one step.</p>
                    <Field label="Company Name"   value={form.name}           onChange={v=>setForm(f=>({...f,name:v}))}           placeholder="Acme Corp" />
                    <Field label="Company Email"  value={form.email}          onChange={v=>setForm(f=>({...f,email:v}))}          placeholder="hello@acmecorp.com" type="email" />
                    <Field label="Admin Email"    value={form.admin_email}    onChange={v=>setForm(f=>({...f,admin_email:v}))}    placeholder="admin@acmecorp.com" type="email" />
                    <Field label="Admin Password" value={form.admin_password} onChange={v=>setForm(f=>({...f,admin_password:v}))} placeholder="••••••••" type="password" />
                    {formErr && <p style={{ fontSize:"12px",color:"#dc2626",marginBottom:"12px" }}>{formErr}</p>}
                    <div style={{ display:"flex",gap:"8px" }}>
                        <button onClick={()=>setShowCreate(false)} style={{ flex:1,padding:"10px",background:"#f9fafb",border:"1px solid #e5e7eb",borderRadius:"8px",fontSize:"13px",color:"#6b7280",cursor:"pointer",fontFamily:"'Inter',sans-serif" }}>Cancel</button>
                        <button onClick={handleCreate} disabled={formSaving} style={{ flex:1,padding:"10px",background:"#6366f1",border:"none",borderRadius:"8px",fontSize:"13px",color:"white",fontWeight:"500",cursor:formSaving?"not-allowed":"pointer",opacity:formSaving?0.7:1,fontFamily:"'Inter',sans-serif" }}>
                            {formSaving ? "Creating..." : "Create Client"}
                        </button>
                    </div>
                </Modal>
            )}

            {/* Client drawer */}
            {selectedClient && (
                <ClientDrawer client={selectedClient} onClose={()=>setSelectedClient(null)} />
            )}
        </div>
    )
}