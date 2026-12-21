import { useEffect, useMemo, useState } from "react";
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
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [token, setToken] = useState(() => sessionStorage.getItem("devhub_access_token") || "");
  const [user, setUser] = useState<User | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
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

  async function login(event: React.FormEvent) {
    event.preventDefault(); setError("");
    try {
      const result = await request<{ user: User; accessToken: string }>("/v1/auth/login", "", { method: "POST", body: JSON.stringify({ identity, password }) });
      sessionStorage.setItem("devhub_access_token", result.accessToken); setToken(result.accessToken); setPassword("");
    } catch (e) { setError(e instanceof Error ? e.message : "Sign in failed"); }
  }
  function signOut() { sessionStorage.removeItem("devhub_access_token"); setToken(""); setUser(null); setWorkspaces([]); setRepositories([]); setWorkspaceId(""); }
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

  if (!user) return <div className="shell auth-shell"><main className="auth-card"><div className="brand"><div className="brand-mark">Z</div><div><b>ZSKBOT</b><small>DEVELOPER PLATFORM</small></div></div><div className="eyebrow">DEVHUB ACCESS</div><h1>Sign in to your workspace.</h1><p>Use an account registered with this DevHub API.</p>{error && <div className="error-box">{error}</div>}<form onSubmit={login} className="auth-form"><label>Email or username<input value={identity} onChange={e=>setIdentity(e.target.value)} autoComplete="username" required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required/></label><button className="primary-btn" disabled={loading || !identity || !password}>Sign in</button></form><small className="muted">API: {API || "same origin"} · No demo account is provided.</small></main></div>;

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
