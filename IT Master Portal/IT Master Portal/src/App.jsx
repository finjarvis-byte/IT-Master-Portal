import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Bell,
  Boxes,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Cloud,
  Command,
  Gauge,
  Headphones,
  LayoutDashboard,
  Menu,
  MonitorSmartphone,
  Plus,
  Search,
  Server,
  Settings,
  ShieldCheck,
  TicketCheck,
  Users,
  X,
  Zap,
} from "lucide-react";

const navItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Service Desk", icon: Headphones, count: 18 },
  { label: "Assets", icon: Boxes },
  { label: "Infrastructure", icon: Server },
  { label: "Security", icon: ShieldCheck, count: 3 },
  { label: "Team", icon: Users },
];

const tickets = [
  { id: "INC-2841", title: "VPN connection drops intermittently", owner: "Maya", initials: "MK", priority: "High", status: "In progress", time: "12m" },
  { id: "REQ-1930", title: "New laptop setup for design team", owner: "Jordan", initials: "JL", priority: "Medium", status: "Waiting", time: "34m" },
  { id: "INC-2838", title: "Email delivery delayed for EU users", owner: "Alex", initials: "AR", priority: "Critical", status: "In progress", time: "48m" },
  { id: "REQ-1927", title: "Adobe license access request", owner: "Priya", initials: "PS", priority: "Low", status: "Open", time: "1h" },
  { id: "INC-2835", title: "Meeting room display not responding", owner: "Noah", initials: "NB", priority: "Medium", status: "Open", time: "2h" },
];

const services = [
  { name: "Core network", uptime: "99.99%", state: "Operational" },
  { name: "Microsoft 365", uptime: "99.96%", state: "Operational" },
  { name: "Customer portal", uptime: "99.81%", state: "Degraded" },
  { name: "Identity services", uptime: "99.99%", state: "Operational" },
];

const metrics = [
  { label: "Open tickets", value: "18", change: "12%", trend: "down", icon: TicketCheck, tone: "blue" },
  { label: "Assets online", value: "1,248", detail: "of 1,273 devices", icon: MonitorSmartphone, tone: "purple" },
  { label: "System uptime", value: "99.96%", change: "0.08%", trend: "up", icon: Activity, tone: "green" },
  { label: "Security score", value: "92", detail: "Excellent posture", icon: ShieldCheck, tone: "orange" },
];

function Sidebar({ active, setActive, open, onClose }) {
  return (
    <>
      {open && <button className="scrim" aria-label="Close menu" onClick={onClose} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <span className="brand-mark"><Command size={20} strokeWidth={2.5} /></span>
          <span>Orbit<span>IT</span></span>
          <button className="mobile-close icon-button" onClick={onClose}><X size={20} /></button>
        </div>
        <p className="nav-caption">Workspace</p>
        <nav>
          {navItems.map(({ label, icon: Icon, count }) => (
            <button
              key={label}
              className={`nav-item ${active === label ? "active" : ""}`}
              onClick={() => { setActive(label); onClose(); }}
            >
              <Icon size={19} />
              <span>{label}</span>
              {count && <small>{count}</small>}
            </button>
          ))}
        </nav>
        <p className="nav-caption second">Manage</p>
        <nav>
          <button className="nav-item"><Settings size={19} /><span>Settings</span></button>
          <button className="nav-item"><CircleHelp size={19} /><span>Help center</span></button>
        </nav>
        <div className="support-card">
          <span><Zap size={17} fill="currentColor" /></span>
          <strong>Need urgent help?</strong>
          <p>Our on-call engineer is available now.</p>
          <button>Contact support <ArrowRight size={15} /></button>
        </div>
        <button className="profile">
          <span className="avatar">JD</span>
          <span><strong>Jamie Davis</strong><small>IT Administrator</small></span>
          <ChevronDown size={16} />
        </button>
      </aside>
    </>
  );
}

function MetricCard({ item }) {
  const Icon = item.icon;
  return (
    <article className="metric-card">
      <div className={`metric-icon ${item.tone}`}><Icon size={21} /></div>
      <span className="more">•••</span>
      <p>{item.label}</p>
      <div className="metric-value">{item.value}</div>
      {item.change ? (
        <small className={item.trend === "up" ? "positive" : "positive"}>
          {item.trend === "down" ? <ArrowDown size={13} /> : "↑"} {item.change}
          <span> from last month</span>
        </small>
      ) : <small className="muted">{item.detail}</small>}
    </article>
  );
}

function TicketTable({ filter, setFilter }) {
  const visible = useMemo(() => {
    if (filter === "All") return tickets;
    return tickets.filter((ticket) => ticket.status === filter);
  }, [filter]);

  return (
    <section className="panel ticket-panel">
      <div className="panel-heading">
        <div><h2>Active tickets</h2><p>Track and resolve service requests</p></div>
        <button className="text-button">View all <ArrowRight size={16} /></button>
      </div>
      <div className="ticket-tabs">
        {["All", "Open", "In progress", "Waiting"].map((tab) => (
          <button key={tab} className={filter === tab ? "selected" : ""} onClick={() => setFilter(tab)}>
            {tab}
          </button>
        ))}
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Ticket</th><th>Priority</th><th>Status</th><th>Owner</th><th>Age</th></tr></thead>
          <tbody>
            {visible.map((ticket) => (
              <tr key={ticket.id}>
                <td><small>{ticket.id}</small><strong>{ticket.title}</strong></td>
                <td><span className={`priority ${ticket.priority.toLowerCase()}`}>{ticket.priority}</span></td>
                <td><span className={`status ${ticket.status.toLowerCase().replace(" ", "-")}`}><i />{ticket.status}</span></td>
                <td><span className="owner-avatar">{ticket.initials}</span>{ticket.owner}</td>
                <td className="age"><Clock3 size={14} /> {ticket.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <div className="empty">No tickets in this view.</div>}
      </div>
    </section>
  );
}

function SystemHealth() {
  return (
    <section className="panel health-panel">
      <div className="panel-heading">
        <div><h2>System health</h2><p>Live service availability</p></div>
        <span className="live"><i /> Live</span>
      </div>
      <div className="health-score">
        <div className="score-ring"><span>98<small>%</small></span></div>
        <div><strong>All systems stable</strong><p>4 of 5 services operational</p></div>
      </div>
      <div className="services">
        {services.map((service) => (
          <div className="service-row" key={service.name}>
            <i className={service.state === "Degraded" ? "degraded" : ""} />
            <span><strong>{service.name}</strong><small>{service.uptime} uptime</small></span>
            <em className={service.state === "Degraded" ? "warning" : ""}>{service.state}</em>
          </div>
        ))}
      </div>
      <button className="full-button"><Gauge size={16} /> Open status page</button>
    </section>
  );
}

function ActivityChart() {
  const bars = [42, 62, 46, 74, 66, 82, 55, 78, 90, 68, 84, 72, 92, 76];
  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div><h2>Ticket activity</h2><p>Created vs resolved over 14 days</p></div>
        <button className="period-button">Last 14 days <ChevronDown size={15} /></button>
      </div>
      <div className="chart-summary">
        <div><span className="legend created" /> <small>Created</small><strong>126</strong></div>
        <div><span className="legend resolved" /> <small>Resolved</small><strong>108</strong></div>
        <span className="resolution"><Check size={14} /> 86% resolution rate</span>
      </div>
      <div className="chart">
        <div className="grid-lines"><i /><i /><i /><i /></div>
        {bars.map((height, index) => (
          <div className="bar-group" key={index}>
            <span className="bar created-bar" style={{ height: `${height}%` }} />
            <span className="bar resolved-bar" style={{ height: `${Math.max(25, height - 12 + (index % 3) * 10)}%` }} />
          </div>
        ))}
      </div>
      <div className="chart-labels"><span>Jul 05</span><span>Jul 08</span><span>Jul 11</span><span>Jul 14</span><span>Today</span></div>
    </section>
  );
}

export default function App() {
  const [active, setActive] = useState("Overview");
  const [filter, setFilter] = useState("All");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar active={active} setActive={setActive} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main>
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMenuOpen(true)}><Menu size={21} /></button>
          <label className="search"><Search size={18} /><input placeholder="Search tickets, assets, or people..." /><kbd>⌘ K</kbd></label>
          <div className="top-actions">
            <button className="icon-button notification" onClick={() => setNotice(!notice)}><Bell size={20} /><i /></button>
            <button className="create-button"><Plus size={18} /> Create ticket</button>
          </div>
          {notice && <div className="notice-popover"><strong>Notifications</strong><p>Three security checks need your review.</p></div>}
        </header>
        <div className="content">
          <div className="welcome">
            <div><p>Saturday, 18 July</p><h1>{active === "Overview" ? "Good evening, Jamie" : active}</h1><span>{active === "Overview" ? "Here’s what’s happening across your IT environment." : `Manage your ${active.toLowerCase()} workspace.`}</span></div>
            <div className="environment"><i /><span><small>Environment</small><strong>All systems operational</strong></span><ChevronDown size={16} /></div>
          </div>
          <section className="metrics">{metrics.map((item) => <MetricCard item={item} key={item.label} />)}</section>
          <div className="dashboard-grid">
            <ActivityChart />
            <SystemHealth />
            <TicketTable filter={filter} setFilter={setFilter} />
          </div>
          <footer><span>Orbit IT Operations Center</span><span>Last synced just now <Cloud size={14} /></span></footer>
        </div>
      </main>
    </div>
  );
}
