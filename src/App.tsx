import { useEffect, useMemo, useState } from "react";
import AuthScreen from "./AuthScreen";
import { Activity, ArrowUpRight, Bell, BookOpen, Bot, CircleDot, Code2, GitBranch, GitPullRequest, LayoutDashboard, LogOut, Menu, Plus, Search, Settings2, ShieldCheck, Terminal, Workflow, X } from "lucide-react";

type User = { id: string; email: string; username: string; displayName?: string | null };
type Workspace = { id: string; name: string; slug: string; };
type Repository = { id: string; name: string; slug: string; description?: string | null; visibility: "PRIVATE" | "INTERNAL" | "PUBLIC"; defaultBranch: string; updatedAt: string; };
const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const nav = [{ label: "Overview", icon: LayoutDashboard }, { label: "Repositories", icon: GitBranch }, { label: "Merge requests", icon: GitPullRequest }, { label: "Issues", icon: CircleDot }, { label: "CI / CD", icon: Workflow }, { label: "Code security", icon: ShieldCheck }, { label: "Web IDE", icon: Code2 }, { label: "Terminal", icon: Terminal }, { label: "AI workspace", icon: Bot }, { label: "Documentation", icon: BookOpen }];
async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, { ...init, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...init?.headers } });
  if (!response.ok) { const payload = await response.json().catch(() => ({})); throw new Error(payload.error || `Request failed (${response.status})`); }
  return response.json() as Promise<T>;
}
export default function App() {
  const [active, setActive] = useState("Overview");
  const [showAuth, setShowAuth] = useState(false);
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [token, setToken] = useState(() => localStorage.getItem("devhub_access_token") || sessionStorage.getItem("devhub_access_token") || "");
  const [user, setUser] = useState<User | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [repoName, setRepoName] = useState("");
  const [repoSlug, setRepoSlug] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceSlug, setWorkspaceSlug] = useState("");
  const shown = useMemo(() => repositories.filter(r => (r.name + r.slug).toLowerCase().includes(query.toLowerCase())), [repositories, query]);

  async function loadWorkspaceData(accessToken: string) {
    setLoading(true); setError("");
    try {
      const data = await request<{ user: User; workspaces: Workspace[] }>("/v1/workspaces", accessToken);
      setUser(data.user); setWorkspaces(data.workspaces);
      const selected = data.workspaces.find(w => w.id === workspaceId) || data.workspaces[0];
      setWorkspaceId(selected?.id || "");
      if (selected) {
        const result = await request<{ repositories: Repository[] }>(`/v1/workspaces/${selected.id}/repositories`, accessToken);
        setRepositories(result.repositories);
      } else setRepositories([]);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load workspace"); setUser(null); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (token) void loadWorkspaceData(token); }, [token]);
  useEffect(() => {
    if (!token || !workspaceId) return;
    let cancelled = false;
    request<{ repositories: Repository[] }>(`/v1/workspaces/${workspaceId}/repositories`, token)
      .then(r => { if (!cancelled) setRepositories(r.repositories); })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : "Unable to load repositories"); });
    return () => { cancelled = true; };
  }, [token, workspaceId]);

  function signOut() { localStorage.removeItem("devhub_access_token"); sessionStorage.removeItem("devhub_access_token"); setToken(""); setUser(null); setWorkspaces([]); setRepositories([]); setWorkspaceId(""); }
  async function createWorkspace(event: React.FormEvent) {
    event.preventDefault(); setError("");
    try {
      const created = await request<Workspace>("/v1/workspaces", token, { method: "POST", body: JSON.stringify({ name: workspaceName, slug: workspaceSlug }) });
      setWorkspaceName(""); setWorkspaceSlug(""); setWorkspaces(v => [...v, created]); setWorkspaceId(created.id); setShowCreate(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Workspace creation failed"); }
  }
  async function createRepository(event: React.FormEvent) {
    event.preventDefault(); setError("");
    try {
      await request("/v1/repositories", token, { method: "POST", body: JSON.stringify({ workspaceId, name: repoName, slug: repoSlug, visibility: "PRIVATE" }) });
      const result = await request<{ repositories: Repository[] }>(`/v1/workspaces/${workspaceId}/repositories`, token);
      setRepositories(result.repositories); setRepoName(""); setRepoSlug(""); setShowCreate(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Repository creation failed"); }
  }

  if (!user && showAuth) return <AuthScreen api={API} loading={loading} error={error} onSuccess={(accessToken) => { setToken(accessToken); }} />;
  if (!user) return <Landing onSignIn={() => setShowAuth(true)} />;

  return <div className="shell">
    <aside className={menu ? "sidebar open" : "sidebar"}>
      <div className="brand"><div className="brand-mark">Z</div><div><b>ZSKBOT</b><small>DEVELOPER PLATFORM</small></div><button className="mobile-close" onClick={() => setMenu(false)}><X size={18}/></button></div>
      <div className="workspace"><span className="workspace-icon">Z</span><select aria-label="Workspace" value={workspaceId} onChange={e=>setWorkspaceId(e.target.value)}><option value="">No workspace</option>{workspaces.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
      <div className="nav-label">WORKSPACE</div><nav>{nav.map(item=><button key={item.label} className={active===item.label?"nav-item selected":"nav-item"} onClick={()=>{setActive(item.label);setMenu(false)}}><item.icon size={17}/><span>{item.label}</span></button>)}</nav>
      <div className="nav-label bottom-label">MANAGE</div><button className="nav-item" onClick={()=>setActive("Settings")}><Settings2 size={17}/>Settings</button>
      <div className="sidebar-foot"><div className="avatar">{user.username.slice(0,1).toUpperCase()}</div><div><b>{user.username}</b><small>{user.email}</small></div><button className="icon-btn" onClick={signOut} aria-label="Sign out"><LogOut size={16}/></button></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-button" onClick={()=>setMenu(true)}><Menu size={19}/></button><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="icon-btn" aria-label="Notifications"><Bell size={17}/></button><button className="new-btn" onClick={()=>setShowCreate(true)}><Plus size={15}/> Create new</button></div></header>
      <div className="content">
        <div className="welcome"><div><div className="eyebrow"><span className="live-dot"/> DEVELOPER CONTROL CENTER</div><h1>{active==="Overview"?"Workspace overview":active}</h1><p>Live data returned by your connected DevHub API.</p></div></div>
        {error && <div className="error-box">{error}</div>}
        {loading && <div className="empty-state">Loading workspace data…</div>}
        {!loading && active==="Overview" && <section className="stats"><Stat icon={<GitBranch/>} label="Repositories" value={String(repositories.length)}/><Stat icon={<GitPullRequest/>} label="Merge requests" value="—" note="Not connected"/><Stat icon={<CircleDot/>} label="Issues" value="—" note="Not connected"/><Stat icon={<Activity/>} label="Pipelines" value="—" note="Not connected"/></section>}
        <div className="section-head"><div><h2>{active==="Overview"?"Repositories":active}</h2><p>{active==="Repositories"?"Repositories stored in the selected workspace":"Live module status"}</p></div>{active==="Overview"||active==="Repositories"?<button className="primary-btn" onClick={()=>setShowCreate(true)} disabled={!workspaceId}><Plus size={15}/> New repository</button>:null}</div>
        {active==="Overview"||active==="Repositories" ? <><div className="repo-toolbar"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a repository…"/></div></div><div className="repo-list">{shown.map(r=><article className="repo-row" key={r.id}><div className="repo-symbol"><Code2 size={19}/></div><div className="repo-info"><div className="repo-title">{r.name}<span className="visibility">{r.visibility}</span></div><div className="repo-path">{r.slug} · {r.defaultBranch}</div><div className="repo-meta"><span>Updated {new Date(r.updatedAt).toLocaleString()}</span></div></div><div className="pipeline"><span/>Repository</div><button className="row-open" aria-label={`Open ${r.name}`}><ArrowUpRight size={17}/></button></article>)}{shown.length===0&&<div className="empty-state">{repositories.length===0?"No repositories in this workspace yet. Create the first repository to begin.":"No repositories match this search."}</div>}</div></> : <div className="empty-state"><b>{active} is not connected yet.</b><p>This module will appear after its backend service is implemented and verified. No placeholder activity or sample records are shown.</p></div>}
        {showCreate && <div className="modal-backdrop"><section className="modal"><div className="panel-head"><h3>Create in DevHub</h3><button className="icon-btn" onClick={()=>setShowCreate(false)}><X size={17}/></button></div>{workspaces.length===0?<form onSubmit={createWorkspace} className="auth-form"><label>Workspace name<input value={workspaceName} onChange={e=>setWorkspaceName(e.target.value)} required/></label><label>Workspace slug<input value={workspaceSlug} onChange={e=>setWorkspaceSlug(e.target.value)} pattern="[a-z0-9][a-z0-9-]*" required/></label><button className="primary-btn">Create workspace</button></form>:<form onSubmit={createRepository} className="auth-form"><label>Repository name<input value={repoName} onChange={e=>setRepoName(e.target.value)} required/></label><label>Repository slug<input value={repoSlug} onChange={e=>setRepoSlug(e.target.value)} pattern="[a-z0-9][a-z0-9._-]*" required/></label><button className="primary-btn" disabled={!workspaceId}>Create private repository</button></form>}</section></div>}
        <footer>ZSKBOT DEVHUB <span>API-CONNECTED FOUNDATION · v0.1.0</span></footer>
      </div>
    </main>
  </div>;
}
function Stat({icon,label,value,note}:{icon:React.ReactNode;label:string;value:string;note?:string}){return <div className="stat"><div className="stat-top">{icon}<span>{label}</span></div><strong>{value}</strong><small>{note||"From API response"}</small></div>}


function Landing({onSignIn}:{onSignIn:()=>void}) {
  const capabilities = [
    { n:"01", title:"Source control", desc:"Quản lý repository và cộng tác mã nguồn trong workspace riêng.", tag:"REPOSITORIES" },
    { n:"02", title:"CI / CD workflows", desc:"Một nền tảng cho quy trình build, kiểm thử và triển khai khi dịch vụ được kết nối.", tag:"AUTOMATION" },
    { n:"03", title:"AI workspace", desc:"Không gian làm việc dành cho tác vụ AI, hỗ trợ quy trình phát triển phần mềm.", tag:"ASSISTED DEVELOPMENT" },
    { n:"04", title:"Web IDE & Terminal", desc:"Định hướng môi trường code và terminal thống nhất trên cùng hệ sinh thái.", tag:"DEVELOPER TOOLS" },
    { n:"05", title:"Security & access", desc:"Nền tảng phân quyền workspace và repository theo vai trò.", tag:"ACCESS CONTROL" },
    { n:"06", title:"Documentation", desc:"Tổ chức tài liệu kỹ thuật cùng dự án và quy trình phát triển.", tag:"KNOWLEDGE" }
  ];
  return <div className="landing">
    <header className="landing-nav"><a className="landing-brand" href="#"><span className="brand-mark">Z</span><span><b>ZSKBOT</b><small>DEVHUB</small></span></a><button className="landing-login" onClick={onSignIn}>Đăng nhập <ArrowUpRight size={15}/></button></header>
    <main>
      <section className="landing-hero">
        <div className="eyebrow"><span className="live-dot"/> DEVELOPER PLATFORM · FOUNDATION</div>
        <h1>Một không gian.<br/><span>Mọi quy trình</span> phát triển.</h1>
        <p className="landing-lead">DevHub kết nối mã nguồn, công cụ phát triển và không gian làm việc vào một nền tảng thống nhất dành cho đội ngũ kỹ thuật.</p>
        <div className="landing-actions"><button className="landing-primary" onClick={onSignIn}>Truy cập DevHub <ArrowUpRight size={16}/></button><a href="#platform">Khám phá nền tảng <span>↓</span></a></div>
        <div className="landing-console"><div className="console-top"><span>DEVHUB / WORKSPACE</span><span>PLATFORM OVERVIEW</span></div><div className="console-body"><div className="console-side"><i></i><i></i><i></i><i></i></div><div className="console-main"><div className="console-kicker">DEVELOPER CONTROL CENTER</div><div className="console-title">Build with clarity.</div><div className="console-lines"><i></i><i></i><i></i></div><div className="console-grid"><span>REPOSITORIES</span><span>WORKSPACES</span><span>TOOLCHAIN</span></div></div></div><div className="console-bottom"><span>SECURE BY DESIGN</span><span>MODULAR ARCHITECTURE</span><span>API-DRIVEN</span></div></div>
        <div className="landing-scroll">SCROLL TO EXPLORE <span>↓</span></div>
      </section>
      <section className="landing-section" id="platform"><div className="section-index">01 / PLATFORM</div><div className="landing-section-head"><h2>Công cụ cần thiết.<br/>Trong cùng một hệ sinh thái.</h2><p>Kiến trúc module cho phép mở rộng từng năng lực mà không làm mất đi trải nghiệm thống nhất.</p></div><div className="capability-grid">{capabilities.map(x=><article className="capability" key={x.n}><div className="capability-top"><span>{x.n}</span><ArrowUpRight size={16}/></div><h3>{x.title}</h3><p>{x.desc}</p><small>{x.tag}</small></article>)}</div></section>
      <section className="landing-band"><div className="section-index">02 / PRINCIPLES</div><div className="principles"><div><b>01</b><h3>API-driven</h3><p>Dữ liệu thật từ backend, không dùng số liệu minh họa giả.</p></div><div><b>02</b><h3>Modular</h3><p>Mỗi module có ranh giới rõ ràng và có thể triển khai độc lập.</p></div><div><b>03</b><h3>Access-aware</h3><p>Workspace và repository được kiểm soát theo vai trò.</p></div></div></section>
      <section className="landing-cta"><div className="section-index">03 / GET STARTED</div><h2>Sẵn sàng làm việc<br/>trong DevHub?</h2><p>Đăng nhập để truy cập workspace của bạn.</p><button className="landing-primary" onClick={onSignIn}>Đăng nhập tài khoản <ArrowUpRight size={16}/></button></section>
    </main>
    <footer className="landing-footer"><span>ZSKBOT DEVHUB</span><span>DEVELOPER PLATFORM · v0.1.0</span></footer>
  </div>;
}
