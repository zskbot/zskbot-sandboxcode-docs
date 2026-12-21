import { useState } from 'react';
import { Activity, ArrowDown, ArrowUpRight, Bell, Blocks, BookOpen, Bot, CheckCircle2, ChevronDown, CircleDot, Code2, Command, GitBranch, GitCommitHorizontal, GitFork, GitMerge, GitPullRequest, LayoutDashboard, Menu, Plus, Search, Settings2, ShieldCheck, Terminal, Workflow, X } from 'lucide-react';

const projects = [
  { name: 'wwwihost', path: 'zskbot/wwwihost', language: 'TypeScript', color: '#3178c6', updated: 'Updated 12 minutes ago', status: 'Passing', visibility: 'Private' },
  { name: 'OPECLAX.AI', path: 'zskbot/OPECLAX.AI', language: 'Swift', color: '#f05138', updated: 'Updated 2 hours ago', status: 'Passing', visibility: 'Public' },
  { name: 'ITermux-ios', path: 'zskbot/ITermux-ios', language: 'Swift', color: '#f05138', updated: 'Updated yesterday', status: 'Review', visibility: 'Private' },
];
const nav = [{ label: 'Overview', icon: LayoutDashboard }, { label: 'Repositories', icon: GitBranch }, { label: 'Merge requests', icon: GitPullRequest, count: '3' }, { label: 'Issues', icon: CircleDot, count: '8' }, { label: 'CI / CD', icon: Workflow }, { label: 'Code security', icon: ShieldCheck }, { label: 'Web IDE', icon: Code2 }, { label: 'Terminal', icon: Terminal }, { label: 'AI workspace', icon: Bot }, { label: 'Documentation', icon: BookOpen }];
export default function App() {
  const [active, setActive] = useState('Overview');
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(false);
  const shown = projects.filter(p => (p.name + p.path).toLowerCase().includes(query.toLowerCase()));
  return <div className="shell">
    <aside className={menu ? 'sidebar open' : 'sidebar'}>
      <div className="brand"><div className="brand-mark">Z</div><div><b>ZSKBOT</b><small>DEVELOPER PLATFORM</small></div><button className="mobile-close" onClick={() => setMenu(false)}><X size={18}/></button></div>
      <button className="workspace"><span className="workspace-icon">Z</span><span><b>zskbot workspace</b><small>Personal workspace</small></span><ChevronDown size={15}/></button>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(item => <button key={item.label} className={active === item.label ? 'nav-item selected' : 'nav-item'} onClick={() => {setActive(item.label);setMenu(false)}}><item.icon size={17}/><span>{item.label}</span>{item.count && <em>{item.count}</em>}</button>)}</nav>
      <div className="nav-label bottom-label">MANAGE</div>
      <button className="nav-item" onClick={() => setActive('Settings')}><Settings2 size={17}/>Settings</button>
      <div className="sidebar-foot"><div className="avatar">Z</div><div><b>zskbot</b><small>Administrator</small></div><MoreDots/></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-button" onClick={() => setMenu(true)}><Menu size={19}/></button><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="icon-btn"><Search size={17}/></button><button className="icon-btn"><Bell size={17}/></button><button className="new-btn"><Plus size={15}/> Create new <ChevronDown size={14}/></button></div></header>
      <div className="content">
        <div className="welcome"><div><div className="eyebrow"><span className="live-dot"/> DEVELOPER CONTROL CENTER</div><h1>{active === 'Overview' ? 'Good work starts here.' : active}</h1><p>Build, review, ship and secure software from one workspace.</p></div><button className="outline-btn"><Command size={15}/> Quick actions</button></div>
        <section className="stats"><Stat icon={<GitBranch/>} label="Repositories" value="12" note="+2 this month"/><Stat icon={<GitPullRequest/>} label="Open merge requests" value="3" note="2 need review"/><Stat icon={<CircleDot/>} label="Open issues" value="8" note="Across 4 projects"/><Stat icon={<Activity/>} label="Pipeline success" value="96.4%" note="Last 30 days"/></section>
        <div className="section-head"><div><h2>Repositories</h2><p>Your active development projects</p></div><button className="primary-btn"><Plus size={15}/> New repository</button></div>
        <div className="repo-toolbar"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a repository..."/></div><button className="filter-btn">Recently updated <ChevronDown size={14}/></button></div>
        <div className="repo-list">{shown.map(p=><article className="repo-row" key={p.name}><div className="repo-symbol"><Code2 size={19}/></div><div className="repo-info"><div className="repo-title">{p.name}<span className="visibility">{p.visibility}</span></div><div className="repo-path">{p.path}</div><div className="repo-meta"><span><i style={{background:p.color}}/>{p.language}</span><span><GitCommitHorizontal size={14}/>{p.updated}</span></div></div><div className={'pipeline '+(p.status==='Passing'?'ok':'review')}><span/>{p.status}</div><button className="row-open"><ArrowUpRight size={17}/></button></article>)}</div>
        <div className="lower-grid"><section className="panel"><div className="panel-head"><h3>Recent activity</h3><button>View all <ArrowUpRight size={14}/></button></div><ActivityRow icon={<GitCommitHorizontal/>} title="Commit pushed" detail="wwwihost · feature/api-workspace" time="12m"/><ActivityRow icon={<GitMerge/>} title="Merge request opened" detail="OPECLAX.AI · !42" time="2h"/><ActivityRow icon={<CheckCircle2/>} title="Pipeline succeeded" detail="ITermux-ios · #108" time="Yesterday"/></section><section className="panel"><div className="panel-head"><h3>Developer tools</h3><span className="muted">QUICK ACCESS</span></div><Tool icon={<Terminal/>} title="Cloud terminal" desc="Run commands in a managed environment"/><Tool icon={<Bot/>} title="AI code assistant" desc="Understand, generate and review code"/><Tool icon={<Blocks/>} title="Packages & artifacts" desc="Manage build outputs and packages"/></section></div>
        <footer> ZSKBOT DEVHUB <span>FOUNDATION PREVIEW · v0.1.0</span></footer>
      </div>
    </main>
  </div>;
}
function Stat({icon,label,value,note}:{icon:React.ReactNode;label:string;value:string;note:string}){return <div className="stat"><div className="stat-top">{icon}<span>{label}</span></div><strong>{value}</strong><small>{note}</small></div>}
function ActivityRow({icon,title,detail,time}:{icon:React.ReactNode;title:string;detail:string;time:string}){return <div className="activity-row"><div className="activity-icon">{icon}</div><div><b>{title}</b><small>{detail}</small></div><time>{time}</time></div>}
function Tool({icon,title,desc}:{icon:React.ReactNode;title:string;desc:string}){return <div className="tool-row"><div className="tool-icon">{icon}</div><div><b>{title}</b><small>{desc}</small></div><ArrowUpRight size={15}/></div>}
function MoreDots(){return <span className="dots">···</span>}
