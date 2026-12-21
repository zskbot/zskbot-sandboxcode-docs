import { useEffect, useMemo, useState } from "react";
import AuthScreen from "./AuthScreen";
import { Activity, ArrowUpRight, Bell, BookOpen, Bot, CircleDot, Code2, GitBranch, GitPullRequest, LayoutDashboard, LogOut, Menu, Plus, Search, Settings2, ShieldCheck, Terminal, Workflow, X } from "lucide-react";

type User = { id: string; email: string; username: string; displayName?: string | null };
type Workspace = { id: string; name: string; slug: string; };
type Repository = { id: string; name: string; slug: string; description?: string | null; visibility: "PRIVATE" | "INTERNAL" | "PUBLIC"; defaultBranch: string; updatedAt: string; };
const API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const nav = [
{label:"Overview",icon:LayoutDashboard,group:"WORKSPACE"},{label:"Repositories",icon:GitBranch,group:"WORKSPACE"},{label:"Members",icon:Activity,group:"WORKSPACE"},
{label:"Code Editor",icon:Code2,group:"CODE WORKSPACE"},{label:"File Explorer",icon:BookOpen,group:"CODE WORKSPACE"},{label:"Git Changes",icon:GitBranch,group:"CODE WORKSPACE"},{label:"Code Review",icon:GitPullRequest,group:"CODE WORKSPACE"},
{label:"Terminal",icon:Terminal,group:"TERMINAL & RUNTIME"},{label:"Runtime Status",icon:Activity,group:"TERMINAL & RUNTIME"},{label:"Process Manager",icon:Workflow,group:"TERMINAL & RUNTIME"},
{label:"AI Workspace",icon:Bot,group:"AI WORKSPACE"},{label:"Model Selector",icon:Settings2,group:"AI WORKSPACE"},{label:"Tool Execution",icon:Workflow,group:"AI WORKSPACE"},
{label:"Pipelines",icon:Workflow,group:"DELIVERY"},{label:"Merge Requests",icon:GitPullRequest,group:"DELIVERY"},{label:"Issues",icon:CircleDot,group:"DELIVERY"},
{label:"Code Security",icon:ShieldCheck,group:"MANAGE"},{label:"Documentation",icon:BookOpen,group:"MANAGE"},{label:"Notifications",icon:Bell,group:"MANAGE"},{label:"Profile",icon:Activity,group:"MANAGE"},{label:"Settings",icon:Settings2,group:"MANAGE"}];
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
      <nav className="devhub-nav">{["WORKSPACE","CODE WORKSPACE","TERMINAL & RUNTIME","AI WORKSPACE","DELIVERY","MANAGE"].map(group=><section className="nav-group" key={group}><div className="nav-label">{group}</div>{nav.filter(item=>item.group===group).map(item=><button key={item.label} className={active===item.label?"nav-item selected":"nav-item"} onClick={()=>{setActive(item.label);setMenu(false)}}><item.icon size={16}/><span>{item.label}</span></button>)}</section>)}</nav>
      <div className="sidebar-foot"><div className="avatar">{user.username.slice(0,1).toUpperCase()}</div><div><b>{user.username}</b><small>{user.email}</small></div><button className="icon-btn" onClick={signOut} aria-label="Sign out"><LogOut size={16}/></button></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-button" onClick={()=>setMenu(true)}><Menu size={19}/></button><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="icon-btn" aria-label="Notifications"><Bell size={17}/></button><button className="new-btn" onClick={()=>setShowCreate(true)}><Plus size={15}/> Create new</button></div></header>
      <div className="content">
        <div className="welcome"><div><div className="eyebrow"><span className="live-dot"/> DEVELOPER CONTROL CENTER</div><h1>{active==="Overview"?"Workspace overview":active}</h1><p>Live data returned by your connected DevHub API.</p></div></div>
        {error && <div className="error-box">{error}</div>}
        <ModulePreview active={active} />
        {loading && <div className="empty-state">Loading workspace data…</div>}
        {!loading && active==="Overview" && <section className="stats"><Stat icon={<GitBranch/>} label="Repositories" value={String(repositories.length)}/><Stat icon={<GitPullRequest/>} label="Merge requests" value="—" note="Not connected"/><Stat icon={<CircleDot/>} label="Issues" value="—" note="Not connected"/><Stat icon={<Activity/>} label="Pipelines" value="—" note="Not connected"/></section>}
        {(active==="Overview"||active==="Repositories") && <><div className="section-head"><div><h2>{active==="Overview"?"Repositories":active}</h2><p>{active==="Repositories"?"Repositories stored in the selected workspace":"Live module status"}</p></div>{active==="Overview"||active==="Repositories"?<button className="primary-btn" onClick={()=>setShowCreate(true)} disabled={!workspaceId}><Plus size={15}/> New repository</button>:null}</div>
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

function ModulePreview({active}:{active:string}) {
const data:Record<string,[string,string,string[]]> = {
"Members":["Members & permissions","Manage workspace access and role assignments.",["Member directory","Workspace roles","Invitations"]],
"Code Editor":["Code workspace","A focused editor with project navigation and a dedicated working area.",["Explorer","Editor canvas","Problems & output"]],
"File Explorer":["Project files","Browse repository structure and inspect files.",["File tree","Selected file","File details"]],
"Git Changes":["Git changes","Review working tree changes and branch context.",["Current branch","Changed files","Commit summary"]],
"Code Review":["Code review","Inspect proposed changes and review discussions.",["Review queue","Diff viewer","Comments"]],
"Terminal":["Terminal","A terminal workspace with readable console and mobile controls.",["Terminal session","Command input","Session controls"]],
"Runtime Status":["Runtime status","Inspect runtime health and connected environments.",["Runtime overview","Environment","Resource metrics"]],
"Process Manager":["Process manager","A structured view for active processes.",["Process list","Process details","Execution history"]],
"AI Workspace":["AI workspace","Conversations, project context and tool-assisted tasks.",["Conversation panel","Context sources","Tool activity"]],
"Model Selector":["Model settings","Review model providers and configuration.",["Available providers","Model configuration","Capability details"]],
"Tool Execution":["Tool execution","Inspect tools, permissions and execution history.",["Tool catalog","Permission review","Execution log"]],
"Pipelines":["Pipelines","Pipeline runs, stages and artifacts.",["Pipeline list","Run details","Artifacts"]],
"Merge Requests":["Merge requests","Review proposed changes and approval status.",["Review queue","Request detail","Approvals"]],
"Issues":["Issues","Track work items with filters and ownership.",["Issue board","Issue detail","Labels & milestones"]],
"Code Security":["Code security","Security findings, policies and remediation.",["Security overview","Findings","Policies"]],
"Documentation":["Documentation","Project documentation organized by repository and topic.",["Documentation tree","Article reader","Search docs"]],
"Notifications":["Notifications","A unified inbox for workspace and account events.",["All activity","Mentions","Preferences"]],
"Profile":["Personal profile","Manage your public identity and account details.",["Profile details","Account identity","Sessions"]],
"Settings":["Settings","Manage preferences, security and connected services.",["General preferences","Security","Connected services"]]
};
if(active==="Overview"||active==="Repositories")return null;
const d=data[active];if(!d)return null;
return <section className="module-preview"><div className="module-head"><div className="eyebrow"><span className="live-dot"/>DEVHUB / {active.toUpperCase()}</div><h2>{d[0]}</h2><p>{d[1]}</p></div><div className="module-layout"><div className="module-primary"><div className="module-toolbar"><span>SCREEN DESIGN PREVIEW</span><span>UI / UX DRAFT</span></div><div className="module-placeholder"><div className="module-icon"><Code2 size={22}/></div><h3>{d[2][0]}</h3><p>Giao diện đang được hoàn thiện. Không hiển thị dữ liệu mẫu hoặc giả lập hoạt động.</p><div className="skeleton-row"/><div className="skeleton-row short"/></div></div><div className="module-secondary">{d[2].slice(1).map((s,i)=><article className="module-card" key={s}><small>0{i+2} / COMPONENT</small><b>{s}</b><span>Layout preview · Chưa kết nối</span></article>)}<article className="module-note"><b>Design status</b><p>Chỉ thiết kế UI/UX ở giai đoạn này. API và thao tác nghiệp vụ sẽ chờ duyệt toàn bộ giao diện.</p></article></div></div></section>;
}
