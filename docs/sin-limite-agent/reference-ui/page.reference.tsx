"use client";

import {
  Activity,
  ArrowRight,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Bot,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  CloudUpload,
  FileText,
  Filter,
  Globe2,
  Image as ImageIcon,
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  Menu,
  MessageCircle,
  MessagesSquare,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  UserRound,
  UserRoundCheck,
  UsersRound,
  WandSparkles,
  X,
  Zap,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";

type View =
  | "inicio"
  | "conversaciones"
  | "supervision"
  | "crm"
  | "agenda"
  | "catalogo"
  | "agente"
  | "conocimiento"
  | "automatizaciones"
  | "canales"
  | "integraciones"
  | "modulos"
  | "analitica"
  | "equipo"
  | "configuracion"
  | "superadmin";

type Conversation = {
  id: number;
  name: string;
  initials: string;
  color: string;
  time: string;
  preview: string;
  tag: string;
  unread?: number;
  status: "IA" | "Humano";
  assignee: string | null;
  department: string;
  channel: "WhatsApp" | "Instagram" | "Webchat";
  priority: "Normal" | "Alta" | "Urgente";
};

type AssignmentMap = Record<number, string | null>;

const conversations: Conversation[] = [
  { id: 1, name: "María Valdez", initials: "MV", color: "violet", time: "11:42", preview: "Perfecto, entonces nos vemos el jueves…", tag: "Visita", unread: 2, status: "Humano", assignee: "Natalia Cruz", department: "Servicio al cliente", channel: "WhatsApp", priority: "Normal" },
  { id: 2, name: "Carlos Méndez", initials: "CM", color: "blue", time: "11:18", preview: "¿Tienen disponibilidad para 8 personas?", tag: "Reserva", status: "IA", assignee: null, department: "Reservas", channel: "Instagram", priority: "Alta" },
  { id: 3, name: "Ana Sofía", initials: "AS", color: "rose", time: "10:54", preview: "Me gustaría hablar con una asesora.", tag: "Intervención", unread: 1, status: "Humano", assignee: "Andrea Rodríguez", department: "Servicio al cliente", channel: "WhatsApp", priority: "Urgente" },
  { id: 4, name: "Javier Robles", initials: "JR", color: "amber", time: "Ayer", preview: "Gracias por las fotos del apartamento.", tag: "Seguimiento", status: "Humano", assignee: "Samuel Reyes", department: "Ventas", channel: "Webchat", priority: "Normal" },
  { id: 5, name: "Lucía Peña", initials: "LP", color: "green", time: "Ayer", preview: "¿Cuál tratamiento me recomiendan?", tag: "Consulta", status: "IA", assignee: null, department: "Reservas", channel: "WhatsApp", priority: "Normal" },
];

const navGroups = [
  {
    label: "OPERACIÓN",
    items: [
      ["inicio", "Inicio", LayoutDashboard],
      ["conversaciones", "Conversaciones", Inbox],
      ["supervision", "Supervisión", UserRoundCheck],
      ["crm", "CRM", KanbanSquare],
      ["agenda", "Agenda y reservas", CalendarDays],
    ],
  },
  {
    label: "INTELIGENCIA",
    items: [
      ["catalogo", "Catálogo multimedia", ImageIcon],
      ["agente", "Agente IA", Bot],
      ["conocimiento", "Conocimiento", FileText],
      ["automatizaciones", "Automatizaciones", Zap],
      ["canales", "Canales y widget", Globe2],
      ["integraciones", "Integraciones", ArrowLeftRight],
    ],
  },
  {
    label: "GESTIÓN",
    items: [
      ["analitica", "Analítica", BarChart3],
      ["equipo", "Equipo", UsersRound],
      ["modulos", "Módulos y planes", SlidersHorizontal],
      ["configuracion", "Configuración", Settings],
    ],
  },
] as const;

const media = [
  { title: "HydraFacial Deluxe", kind: "Tratamiento", price: "RD$ 5,500", image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=80", requests: 42 },
  { title: "Limpieza profunda", kind: "Tratamiento", price: "RD$ 3,200", image: "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?auto=format&fit=crop&w=900&q=80", requests: 28 },
  { title: "Sonrisa estética", kind: "Servicio", price: "Desde RD$ 8,900", image: "https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=900&q=80", requests: 19 },
  { title: "Masaje relajante", kind: "Experiencia", price: "RD$ 2,800", image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=80", requests: 17 },
];

const appointments = [
  { time: "09:00", title: "HydraFacial Deluxe", person: "María Valdez", color: "purple", status: "Confirmada" },
  { time: "10:30", title: "Consulta inicial", person: "Lucía Peña", color: "blue", status: "Confirmada" },
  { time: "12:00", title: "Visita de seguimiento", person: "Javier Robles", color: "green", status: "Pendiente" },
  { time: "15:30", title: "Limpieza profunda", person: "Ana Sofía", color: "orange", status: "Confirmada" },
];

const stages = [
  { title: "Nuevos", count: 4, value: "RD$ 36K", color: "gray", cards: [["Carlos Méndez", "Reserva para 8 personas", "Hoy"], ["Lucía Peña", "Consulta de tratamiento", "Hoy"], ["Paula Santos", "Interés en promoción", "Ayer"]] },
  { title: "Calificados", count: 3, value: "RD$ 81K", color: "blue", cards: [["María Valdez", "HydraFacial Deluxe", "Hoy"], ["Javier Robles", "Paquete trimestral", "2d"], ["José Ariel", "Consulta estética", "3d"]] },
  { title: "Agendados", count: 2, value: "RD$ 47K", color: "purple", cards: [["Ana Sofía", "Limpieza profunda", "Jue 3:30"], ["Elena Marte", "Plan wellness", "Vie 11:00"]] },
  { title: "Cerrados", count: 2, value: "RD$ 62K", color: "green", cards: [["Raúl Guzmán", "Paquete facial", "Ganado"], ["Sofía Díaz", "Membresía anual", "Ganado"]] },
];

function Avatar({ initials, color = "violet", small = false }: { initials: string; color?: string; small?: boolean }) {
  return <span className={`avatar avatar-${color} ${small ? "avatar-small" : ""}`}>{initials}</span>;
}

function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: string }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

function Topbar({ title, subtitle, onMenu }: { title: string; subtitle?: string; onMenu: () => void }) {
  return (
    <header className="topbar">
      <div className="topbar-title">
        <button className="icon-btn mobile-menu" aria-label="Abrir menú" onClick={onMenu}><Menu size={19} /></button>
        <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      </div>
      <div className="topbar-actions">
        <div className="global-search"><Search size={16} /><input aria-label="Buscar" placeholder="Buscar cliente, conversación…" /><kbd>⌘ K</kbd></div>
        <button className="icon-btn notification" aria-label="Notificaciones"><Bell size={18} /><i /></button>
        <Avatar initials="AR" color="violet" small />
      </div>
    </header>
  );
}

function Sidebar({ active, setActive, open, close }: { active: View; setActive: (view: View) => void; open: boolean; close: () => void }) {
  return (
    <>
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand"><span className="brand-mark"><MessageCircle size={20} fill="currentColor" /></span><span><strong>Sin Límite</strong><small>AGENT</small></span><button className="close-sidebar" onClick={close}><X size={18} /></button></div>
        <div className="workspace-switcher">
          <span className="workspace-icon"><Stethoscope size={18} /></span>
          <span><strong>Clínica Aurora</strong><small>Plan Pro</small></span>
          <ChevronDown size={16} />
        </div>
        <nav>
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <label>{group.label}</label>
              {group.items.map(([id, text, Icon]) => (
                <button key={id} className={active === id ? "active" : ""} onClick={() => { setActive(id as View); close(); }}>
                  <Icon size={18} /> <span>{text}</span>
                  {id === "conversaciones" && <em>3</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className={active === "superadmin" ? "active" : ""} onClick={() => setActive("superadmin")}><ShieldCheck size={18} /><span>Superadministración</span></button>
          <div className="connection"><i /> WhatsApp conectado <small>+1 809 555 0142</small></div>
        </div>
      </aside>
      {open && <button className="sidebar-scrim" aria-label="Cerrar menú" onClick={close} />}
    </>
  );
}

function Metric({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: typeof Activity; tone: string }) {
  return <article className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={19} /></div><div className="metric-meta"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></article>;
}

function Dashboard({ go }: { go: (view: View) => void }) {
  return (
    <div className="page dashboard-page">
      <section className="hero-line">
        <div><span className="eyebrow"><Sparkles size={14} /> Centro de operaciones</span><h2>Buenos días, Andrea.</h2><p>Esto es lo que tus agentes están resolviendo hoy.</p></div>
        <div className="hero-actions"><button className="secondary-btn"><CalendarDays size={17} /> 16 ago, 2026</button><button className="primary-btn" onClick={() => go("agente")}><Plus size={17} /> Crear agente</button></div>
      </section>
      <section className="metrics-grid">
        <Metric label="Conversaciones hoy" value="148" detail="↑ 18% vs. ayer" icon={MessageCircle} tone="purple" />
        <Metric label="Reservas confirmadas" value="23" detail="RD$ 84,600 potencial" icon={CalendarDays} tone="blue" />
        <Metric label="Resueltas por IA" value="87%" detail="129 sin intervención" icon={Bot} tone="green" />
        <Metric label="Tiempo de respuesta" value="4.2s" detail="↓ 1.3s esta semana" icon={Clock3} tone="orange" />
      </section>
      <section className="dashboard-grid">
        <article className="panel activity-panel">
          <div className="panel-head"><div><h3>Conversaciones resueltas</h3><p>Últimos 7 días</p></div><button className="ghost-select">7 días <ChevronDown size={14} /></button></div>
          <div className="chart-wrap">
            <div className="chart-y"><span>160</span><span>120</span><span>80</span><span>40</span><span>0</span></div>
            <div className="bar-chart">{[74, 92, 68, 108, 96, 126, 88].map((n, i) => <div className="bar-column" key={i}><div className="bar-bg"><i style={{ height: `${n / 1.6}%` }}><b>{n}</b></i></div><span>{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"][i]}</span></div>)}</div>
          </div>
          <div className="chart-legend"><span><i className="legend-purple" /> IA resolvió 87%</span><span><i className="legend-gray" /> Equipo 13%</span></div>
        </article>
        <article className="panel upcoming-panel">
          <div className="panel-head"><div><h3>Próximas reservas</h3><p>Hoy, 16 de agosto</p></div><button className="link-btn" onClick={() => go("agenda")}>Ver agenda <ArrowRight size={14} /></button></div>
          <div className="appointment-list">
            {appointments.slice(0, 3).map((item) => <div className="appointment-row" key={item.time}><time>{item.time}</time><i className={`appointment-line ${item.color}`} /><div><strong>{item.title}</strong><span>{item.person}</span></div><Pill tone={item.status === "Confirmada" ? "green" : "amber"}>{item.status}</Pill></div>)}
          </div>
        </article>
        <article className="panel ai-panel">
          <div className="panel-head"><div><h3>Actividad de los agentes</h3><p>En tiempo real</p></div><span className="live"><i /> En vivo</span></div>
          <div className="agent-stats">
            <div className="agent-orb"><Bot size={27} /><span>3</span></div>
            <div><strong>3 agentes activos</strong><p>Atendiendo 18 conversaciones</p></div>
          </div>
          <div className="mini-progress"><span>Capacidad disponible <b>64%</b></span><div><i style={{ width: "64%" }} /></div></div>
          <div className="agent-actions"><button onClick={() => go("conversaciones")}><MessageCircle size={15} /> Ver conversaciones</button><button onClick={() => go("agente")}><Settings size={15} /> Configurar</button></div>
        </article>
        <article className="panel funnel-panel">
          <div className="panel-head"><div><h3>Embudo comercial</h3><p>Este mes</p></div><button className="link-btn" onClick={() => go("crm")}>Abrir CRM <ArrowRight size={14} /></button></div>
          <div className="funnel"><div><i style={{ width: "100%" }} /><span>184</span><small>Nuevos</small></div><div><i style={{ width: "75%" }} /><span>126</span><small>Calificados</small></div><div><i style={{ width: "50%" }} /><span>72</span><small>Agendados</small></div><div><i style={{ width: "28%" }} /><span>41</span><small>Cerrados</small></div></div>
        </article>
      </section>
    </div>
  );
}

function Conversations({ assignments, setAssignments }: { assignments: AssignmentMap; setAssignments: (value: AssignmentMap) => void }) {
  const currentUser = "Andrea Rodríguez";
  const [selected, setSelected] = useState(1);
  const [scope, setScope] = useState<"mine" | "department" | "unassigned">("department");
  const [mode, setMode] = useState<"IA" | "Humano">("Humano");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState<{ text: string; author: string }[]>([]);
  const current = conversations.find((item) => item.id === selected) ?? conversations[0];
  const assignee = assignments[current.id];
  const lockedByOther = mode === "Humano" && Boolean(assignee) && assignee !== currentUser;
  const visibleConversations = conversations.filter((item) => {
    if (scope === "mine") return assignments[item.id] === currentUser;
    if (scope === "unassigned") return !assignments[item.id];
    return item.department === "Servicio al cliente" || assignments[item.id] === currentUser;
  });

  const takeHumanControl = () => {
    if (assignee && assignee !== currentUser) return;
    setAssignments({ ...assignments, [current.id]: currentUser });
    setMode("Humano");
  };

  const sendMessage = () => {
    const clean = message.trim();
    if (!clean || lockedByOther) return;
    if (mode === "IA") {
      setAssignments({ ...assignments, [current.id]: currentUser });
      setMode("Humano");
    }
    setSent([...sent, { text: clean, author: currentUser }]);
    setMessage("");
  };

  return (
    <div className="inbox-layout">
      <section className="conversation-list">
        <div className="list-heading"><div><h2>Conversaciones</h2><p>148 activas · 3 sin leer</p></div><button className="square-primary" aria-label="Nueva conversación"><Plus size={18} /></button></div>
        <div className="inbox-search"><Search size={16} /><input placeholder="Buscar conversación" /><button aria-label="Filtrar"><Filter size={15} /></button></div>
        <div className="inbox-tabs inbox-scope-tabs">
          <button className={scope === "mine" ? "active" : ""} onClick={() => setScope("mine")}>Mías <span>1</span></button>
          <button className={scope === "department" ? "active" : ""} onClick={() => setScope("department")}>Mi equipo <span>3</span></button>
          <button className={scope === "unassigned" ? "active" : ""} onClick={() => setScope("unassigned")}>Sin asignar <span>2</span></button>
        </div>
        <div className="conversation-scroll">{visibleConversations.map((c) => (
          <button className={`conversation-item ${selected === c.id ? "selected" : ""}`} onClick={() => { setSelected(c.id); setMode(c.status); }} key={c.id}>
            <Avatar initials={c.initials} color={c.color} />
            <div className="conversation-copy">
              <div><strong>{c.name}</strong><time>{c.time}</time></div>
              <p>{c.preview}</p>
              <div className="conversation-labels"><Pill tone={c.tag === "Intervención" ? "rose" : c.tag === "Reserva" ? "blue" : "purple"}>{c.tag}</Pill><span className="owner-mini">{assignments[c.id] ?? "Sin asignar"}</span></div>
            </div>
            {c.unread && <b className="unread">{c.unread}</b>}
          </button>
        ))}</div>
      </section>
      <section className="chat-pane">
        <div className="chat-header">
          <div className="chat-person"><Avatar initials={current.initials} color={current.color} /><div><strong>{current.name}</strong><span><i /> en línea · {current.channel}</span></div></div>
          <div className="chat-actions">
            <div className="mode-toggle">
              <button className={mode === "IA" ? "active" : ""} disabled={lockedByOther} onClick={() => { setMode("IA"); setAssignments({ ...assignments, [current.id]: null }); }}><Bot size={14} /> IA</button>
              <button className={mode === "Humano" ? "active" : ""} disabled={lockedByOther} onClick={takeHumanControl}><UserRound size={14} /> Humano</button>
            </div>
            <button className="icon-btn" aria-label="Más opciones"><MoreHorizontal size={18} /></button>
          </div>
        </div>
        <div className="chat-body">
          <div className={`assignment-banner ${lockedByOther ? "locked" : ""}`}>
            <span className="assignment-avatar">{lockedByOther && assignee ? assignee.split(" ").map(value => value[0]).join("") : mode === "IA" ? <Bot size={14} /> : "AR"}</span>
            <div><strong>{mode === "IA" ? "Aurora Concierge tiene el control" : assignee ? `En atención por ${assignee}` : "Disponible para asignar"}</strong><small>{mode === "IA" ? "El equipo puede observar o intervenir" : `${current.department} · Propiedad exclusiva`}</small></div>
            {lockedByOther ? <Pill tone="amber">Bloqueada para otros usuarios</Pill> : <Pill tone="green">Puedes responder</Pill>}
          </div>
          <div className="date-divider"><span>HOY</span></div>
          <div className="bubble incoming"><div className="message-author customer-author"><span>MV</span><strong>María Valdez</strong><small>Cliente</small></div><p>Hola, vi su promoción de HydraFacial. ¿Me puedes dar más información?</p><time>11:35</time></div>
          <div className="ai-note"><Bot size={13} /> El agente consultó el catálogo “Tratamientos faciales”</div>
          <div className="bubble outgoing ai-bubble"><div className="message-author"><span className="author-ai"><Bot size={11} /></span><strong>Aurora Concierge</strong><small>Agente IA</small></div><div className="media-message"><Image unoptimized width={148} height={134} src={media[0].image} alt="HydraFacial Deluxe" /><div><strong>HydraFacial Deluxe</strong><span>Limpieza, extracción e hidratación profunda</span><b>RD$ 5,500</b></div></div><p>¡Claro, María! ✨ Este tratamiento dura 60 minutos y no requiere tiempo de recuperación.</p><time>11:36 <Check size={13} /></time></div>
          <div className="bubble incoming"><div className="message-author customer-author"><span>MV</span><strong>María Valdez</strong><small>Cliente</small></div><p>Me encanta. ¿Tienen espacio el jueves después de las 3?</p><time>11:39</time></div>
          <div className="ai-note"><CalendarDays size={13} /> Se verificó disponibilidad: jueves 3:30 p. m. y 5:00 p. m.</div>
          <div className="bubble outgoing ai-bubble"><div className="message-author"><span className="author-ai"><Bot size={11} /></span><strong>Aurora Concierge</strong><small>Agente IA</small></div><p>Tenemos disponible a las <strong>3:30 p. m.</strong> o <strong>5:00 p. m.</strong> ¿Cuál prefieres?</p><div className="quick-options"><button>3:30 p. m.</button><button>5:00 p. m.</button></div><time>11:40 <Check size={13} /></time></div>
          <div className="bubble incoming"><div className="message-author customer-author"><span>MV</span><strong>María Valdez</strong><small>Cliente</small></div><p>A las 3:30 está perfecto.</p><time>11:42</time></div>
          <div className="bubble outgoing human-bubble"><div className="message-author"><span>NC</span><strong>Natalia Cruz</strong><small>Especialista</small></div><p>Perfecto, María. Ya tomé la conversación y estoy confirmando personalmente tu reserva.</p><time>11:43 <Check size={13} /></time></div>
          {sent.map((item, index) => <div className="bubble outgoing human-bubble" key={index}><div className="message-author"><span>AR</span><strong>{item.author}</strong><small>Supervisora</small></div><p>{item.text}</p><time>Ahora <Check size={13} /></time></div>)}
        </div>
        <div className={`composer ${lockedByOther ? "composer-locked" : ""}`}>
          {lockedByOther ? <><span className="composer-lock"><ShieldCheck size={17} /></span><div className="locked-copy"><strong>{assignee} está atendiendo esta conversación</strong><small>Solicita o realiza la reasignación desde Supervisión.</small></div></> : <><div className="composer-tools"><button aria-label="Adjuntar archivo"><Plus size={18} /></button><button aria-label="Adjuntar imagen"><ImageIcon size={18} /></button><button aria-label="Asistente de escritura"><WandSparkles size={18} /></button></div><input value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") sendMessage(); }} placeholder={mode === "IA" ? "Escribe para intervenir; la IA se pausará…" : `Responder como ${currentUser}…`} /><button aria-label="Enviar mensaje" className="send-btn" onClick={sendMessage}><Send size={17} /></button></>}
        </div>
      </section>
      <aside className="contact-pane">
        <div className="contact-profile"><Avatar initials={current.initials} color={current.color} /><h3>{current.name}</h3><p>+1 809 555 0178</p><div><button aria-label="Mensaje"><MessageCircle size={16} /></button><button aria-label="Agenda"><CalendarDays size={16} /></button><button aria-label="Más"><MoreHorizontal size={16} /></button></div></div>
        <div className="contact-section"><div className="section-label">PROPIEDAD DE CONVERSACIÓN</div><div className="ownership-card"><span className="ownership-avatar">{assignee ? assignee.split(" ").map(value => value[0]).join("") : <Bot size={14} />}</span><div><strong>{assignee ?? "Aurora Concierge"}</strong><small>{assignee ? current.department : "Atención automática"}</small></div><Pill tone={lockedByOther ? "amber" : "green"}>{assignee ? "Asignada" : "IA"}</Pill></div></div>
        <div className="contact-section"><div className="section-label">ESTADO DEL LEAD <button>Editar</button></div><Pill tone="purple">Calificado</Pill><div className="lead-value"><span>Valor potencial</span><strong>RD$ 5,500</strong></div></div>
        <div className="contact-section"><div className="section-label">PRÓXIMA RESERVA</div><div className="booking-card"><CalendarDays size={18} /><div><strong>HydraFacial Deluxe</strong><span>Jue, 20 ago · 3:30 p. m.</span></div><ChevronRight size={16} /></div></div>
        <div className="contact-section"><div className="section-label">DATOS CAPTURADOS</div><dl><div><dt>Nombre</dt><dd>{current.name}</dd></div><div><dt>Canal</dt><dd>{current.channel}</dd></div><div><dt>Interés</dt><dd>Tratamiento facial</dd></div><div><dt>Agente</dt><dd>Aurora Concierge</dd></div></dl></div>
        <div className="contact-section"><div className="section-label">ETIQUETAS <button><Plus size={13} /></button></div><div className="tag-list"><Pill>Nuevo</Pill><Pill tone="blue">{current.channel}</Pill><Pill tone="purple">Facial</Pill></div></div>
      </aside>
    </div>
  );
}

function Supervision({ assignments, setAssignments, openInbox }: { assignments: AssignmentMap; setAssignments: (value: AssignmentMap) => void; openInbox: () => void }) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [target, setTarget] = useState("Andrea Rodríguez");
  const selectedConversation = conversations.find((item) => item.id === selectedId);
  const employees = [
    { name: "Andrea Rodríguez", role: "Supervisora", initials: "AR", color: "violet", active: 4, capacity: 68 },
    { name: "Natalia Cruz", role: "Servicio al cliente", initials: "NC", color: "blue", active: 7, capacity: 88 },
    { name: "Samuel Reyes", role: "Ventas", initials: "SR", color: "green", active: 5, capacity: 74 },
    { name: "Paola Gómez", role: "Reservas", initials: "PG", color: "amber", active: 3, capacity: 42 },
  ];
  return (
    <div className="page supervisor-page">
      <section className="hero-line compact">
        <div><span className="eyebrow"><UserRoundCheck size={14} /> Control operativo</span><h2>Supervisión de conversaciones</h2><p>Vista completa, carga del equipo, propiedad y reasignaciones en tiempo real.</p></div>
        <div className="hero-actions"><span className="live"><i /> Actualización en vivo</span><button className="secondary-btn"><Filter size={16} /> Filtros</button><button className="primary-btn" onClick={openInbox}><MessagesSquare size={16} /> Abrir bandeja</button></div>
      </section>
      <section className="metrics-grid supervisor-metrics">
        <Metric label="Conversaciones activas" value="148" detail="18 en atención humana" icon={MessageCircle} tone="purple" />
        <Metric label="Sin asignar" value="12" detail="4 requieren atención" icon={Inbox} tone="blue" />
        <Metric label="En riesgo de SLA" value="3" detail="Atención inmediata" icon={Clock3} tone="orange" />
        <Metric label="Equipo disponible" value="8/11" detail="73% de capacidad" icon={UsersRound} tone="green" />
      </section>
      <section className="supervisor-layout">
        <article className="panel supervisor-table-card">
          <div className="panel-head supervisor-head"><div><h3>Todas las conversaciones</h3><p>El supervisor puede observar y reasignar sin responder simultáneamente.</p></div><div className="inbox-search supervisor-search"><Search size={15} /><input placeholder="Cliente, empleado o departamento" /></div></div>
          <div className="supervisor-table">
            <div className="supervisor-row supervisor-table-head"><span>CLIENTE</span><span>CANAL</span><span>ESTADO</span><span>PROPIETARIO</span><span>DEPARTAMENTO</span><span>PRIORIDAD</span><span /></div>
            {conversations.map((item) => {
              const owner = assignments[item.id];
              return <div className="supervisor-row" key={item.id}>
                <span className="supervisor-client"><Avatar initials={item.initials} color={item.color} small /><span><strong>{item.name}</strong><small>{item.preview}</small></span></span>
                <span><Pill tone={item.channel === "WhatsApp" ? "green" : item.channel === "Instagram" ? "rose" : "blue"}>{item.channel}</Pill></span>
                <span><Pill tone={item.status === "IA" ? "purple" : "blue"}>{item.status === "IA" ? "Atención IA" : "Atención humana"}</Pill></span>
                <span className="owner-cell">{owner ? <><span className="tiny-owner">{owner.split(" ").map(value => value[0]).join("")}</span><strong>{owner}</strong></> : <><span className="tiny-owner ai"><Bot size={11} /></span><strong>Sin asignar</strong></>}</span>
                <span>{item.department}</span>
                <span><Pill tone={item.priority === "Urgente" ? "rose" : item.priority === "Alta" ? "amber" : "neutral"}>{item.priority}</Pill></span>
                <span><button className="reassign-btn" onClick={() => { setSelectedId(item.id); setTarget(owner ?? "Andrea Rodríguez"); }}><ArrowLeftRight size={14} /> Reasignar</button></span>
              </div>;
            })}
          </div>
        </article>
        <aside className="panel workload-card">
          <div className="panel-head"><div><h3>Carga del equipo</h3><p>Conversaciones humanas activas</p></div></div>
          <div className="workload-list">{employees.map((employee) => <div className="workload-row" key={employee.name}><Avatar initials={employee.initials} color={employee.color} small /><div><span><strong>{employee.name}</strong><b>{employee.active} activas</b></span><small>{employee.role}</small><div className="workload-progress"><i style={{ width: `${employee.capacity}%` }} /></div></div></div>)}</div>
          <div className="supervisor-rule"><ShieldCheck size={18} /><div><strong>Propiedad exclusiva</strong><p>Solo el propietario puede enviar. Los supervisores observan o reasignan con auditoría.</p></div></div>
        </aside>
      </section>
      {selectedConversation && <div className="modal-backdrop" onMouseDown={() => setSelectedId(null)}><div className="modal reassign-modal" onMouseDown={event => event.stopPropagation()}><div className="modal-head"><div><span className="eyebrow"><ArrowLeftRight size={14} /> Reasignación auditada</span><h2>Reasignar conversación</h2></div><button className="icon-btn" aria-label="Cerrar" onClick={() => setSelectedId(null)}><X size={18} /></button></div><div className="reassign-summary"><Avatar initials={selectedConversation.initials} color={selectedConversation.color} /><div><strong>{selectedConversation.name}</strong><span>{selectedConversation.channel} · {selectedConversation.department}</span></div><Pill tone={selectedConversation.priority === "Urgente" ? "rose" : "amber"}>{selectedConversation.priority}</Pill></div><div className="modal-form"><label><span>NUEVO PROPIETARIO</span><select value={target} onChange={event => setTarget(event.target.value)}>{employees.map(employee => <option key={employee.name}>{employee.name}</option>)}<option value="">Devolver a la cola</option></select></label><label><span>MOTIVO</span><textarea defaultValue="Reasignación por disponibilidad y especialidad del empleado." /></label><div className="transfer-warning"><ShieldCheck size={17} /><p>El campo de respuesta del propietario anterior se bloqueará inmediatamente y el cambio quedará en el historial.</p></div></div><div className="modal-footer"><button className="secondary-btn" onClick={() => setSelectedId(null)}>Cancelar</button><button className="primary-btn" onClick={() => { setAssignments({ ...assignments, [selectedConversation.id]: target || null }); setSelectedId(null); }}><UserRoundCheck size={16} /> Confirmar reasignación</button></div></div></div>}
    </div>
  );
}

function CRM() {
  return <div className="page wide-page"><section className="hero-line compact"><div><span className="eyebrow"><KanbanSquare size={14} /> Pipeline comercial</span><h2>CRM de oportunidades</h2><p>Mueve los contactos según avanza la conversación.</p></div><div className="hero-actions"><button className="secondary-btn"><Filter size={16} /> Filtrar</button><button className="primary-btn"><Plus size={16} /> Nuevo contacto</button></div></section><div className="pipeline-summary"><span><b>11</b> oportunidades</span><span><b>RD$ 226K</b> valor potencial</span><span><b>22%</b> conversión</span></div><section className="kanban-board">{stages.map((stage) => <div className="kanban-column" key={stage.title}><div className="kanban-head"><div><i className={stage.color} /><strong>{stage.title}</strong><span>{stage.count}</span></div><b>{stage.value}</b></div><div className="deal-stack">{stage.cards.map((card, index) => <article className="deal-card" key={card[0]}><div className="deal-top"><Avatar initials={card[0].split(" ").map(v => v[0]).join("")} color={["violet", "blue", "amber"][index % 3]} small /><button><MoreHorizontal size={16} /></button></div><h4>{card[0]}</h4><p>{card[1]}</p><div className="deal-meta"><span><MessageCircle size={13} /> WhatsApp</span><time>{card[2]}</time></div></article>)}</div><button className="add-deal"><Plus size={15} /> Agregar oportunidad</button></div>)}</section></div>;
}

function Agenda({ openModal }: { openModal: () => void }) {
  const days = ["LUN 17", "MAR 18", "MIÉ 19", "JUE 20", "VIE 21", "SÁB 22"];
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow"><CalendarDays size={14} /> Agenda unificada</span><h2>Reservas y citas</h2><p>Todas las citas creadas por IA y por tu equipo.</p></div><div className="hero-actions"><button className="secondary-btn">Hoy</button><button className="secondary-btn">Semana <ChevronDown size={15} /></button><button className="primary-btn" onClick={openModal}><Plus size={16} /> Nueva reserva</button></div></section><section className="calendar-layout"><article className="panel calendar-card"><div className="calendar-toolbar"><button>‹</button><h3>17 – 22 de agosto, 2026</h3><button>›</button></div><div className="week-grid"><div className="time-rail"><span /><time>9 AM</time><time>10 AM</time><time>11 AM</time><time>12 PM</time><time>1 PM</time><time>2 PM</time><time>3 PM</time><time>4 PM</time><time>5 PM</time></div>{days.map((day, index) => <div className={`day-column ${index === 3 ? "today" : ""}`} key={day}><strong>{day}</strong>{Array.from({ length: 9 }).map((_, slot) => <i key={slot} />)}{index === 0 && <div className="calendar-event event-blue" style={{ top: 98 }}><b>10:00</b><span>Consulta inicial</span><small>Lucía Peña</small></div>}{index === 2 && <div className="calendar-event event-green" style={{ top: 196 }}><b>12:00</b><span>Seguimiento</span><small>Javier Robles</small></div>}{index === 3 && <div className="calendar-event event-purple" style={{ top: 339 }}><b>3:30</b><span>HydraFacial</span><small>María Valdez</small></div>}{index === 4 && <div className="calendar-event event-orange" style={{ top: 146 }}><b>11:00</b><span>Limpieza profunda</span><small>Ana Sofía</small></div>}</div>)}</div></article><aside className="panel agenda-side"><div className="panel-head"><div><h3>Hoy</h3><p>4 reservas · 1 pendiente</p></div></div><div className="appointment-list">{appointments.map(item => <div className="appointment-row" key={item.time}><time>{item.time}</time><i className={`appointment-line ${item.color}`} /><div><strong>{item.title}</strong><span>{item.person}</span></div></div>)}</div><div className="availability"><div><strong>Horario disponible</strong><span>9:00 a. m. – 6:00 p. m.</span></div><button><Settings size={15} /></button></div></aside></section></div>;
}

function Catalog({ openModal }: { openModal: () => void }) {
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow"><ImageIcon size={14} /> Biblioteca inteligente</span><h2>Catálogo multimedia</h2><p>La IA encuentra y envía la foto correcta según cada consulta.</p></div><div className="hero-actions"><button className="secondary-btn"><CloudUpload size={16} /> Importar</button><button className="primary-btn" onClick={openModal}><Plus size={16} /> Agregar elemento</button></div></section><div className="catalog-toolbar"><div className="inbox-search catalog-search"><Search size={16} /><input placeholder="Buscar servicio, plato o propiedad…" /></div><div className="catalog-tabs"><button className="active">Todos <span>24</span></button><button>Tratamientos</button><button>Servicios</button><button>Promociones</button></div></div><section className="catalog-grid">{media.map((item) => <article className="catalog-card" key={item.title}><div className="catalog-image" style={{ backgroundImage: `url(${item.image})` }}><Pill tone="white">{item.kind}</Pill><button><MoreHorizontal size={17} /></button></div><div className="catalog-copy"><h3>{item.title}</h3><strong>{item.price}</strong><p>Descripción optimizada para conversación y búsqueda semántica.</p><div><span><Send size={13} /> Enviada {item.requests} veces</span><Pill tone="green"><i /> Activo</Pill></div></div></article>)}</section><section className="smart-info"><span><Sparkles size={22} /></span><div><strong>Selección multimedia con IA</strong><p>Cuando un cliente menciona un servicio, plato o propiedad, el agente cruza intención, disponibilidad y etiquetas para enviar el contenido adecuado.</p></div><button>Configurar reglas <ArrowRight size={15} /></button></section></div>;
}

function Agent() {
  const [temperature, setTemperature] = useState(38);
  const [testMessage, setTestMessage] = useState("");
  const [tests, setTests] = useState<string[]>([]);
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow"><Bot size={14} /> Configuración del agente</span><h2>Aurora Concierge</h2><p>Prompt, modelo, conocimiento, herramientas y canales del agente.</p></div><div className="hero-actions"><Pill tone="green"><i /> En producción</Pill><button className="secondary-btn">Guardar borrador</button><button className="primary-btn">Publicar cambios</button></div></section><section className="agent-builder"><div className="builder-main"><article className="panel form-panel agent-model-panel"><div className="panel-head"><div><h3>Modelo e instrucciones principales</h3><p>Configuración protegida y versionada por agente.</p></div><Pill tone="purple">Versión 8</Pill></div><div className="form-grid"><label><span>Proveedor</span><select defaultValue="OpenAI"><option>OpenAI</option><option>Anthropic</option><option>Google</option></select></label><label><span>Modelo principal</span><select defaultValue="GPT-5 mini"><option>GPT-5 mini</option><option>GPT-5</option><option>Claude Sonnet</option><option>Gemini Flash</option></select></label><label><span>Modelo alternativo</span><select defaultValue="Claude Sonnet"><option>Claude Sonnet</option><option>Gemini Flash</option><option>Sin alternativa</option></select></label><label><span>Límite por respuesta</span><select defaultValue="1,200 tokens"><option>1,200 tokens</option><option>2,500 tokens</option><option>4,000 tokens</option></select></label><label className="full prompt-field"><span>Prompt del sistema</span><textarea defaultValue="Eres Aurora Concierge, el agente oficial de Clínica Aurora. Atiende con calidez y precisión. Consulta exclusivamente las fuentes y herramientas autorizadas. Antes de confirmar una cita valida disponibilidad. Si hay una queja, baja confianza o solicitud explícita, transfiere al departamento correcto con un resumen estructurado. Nunca inventes precios, disponibilidad ni diagnósticos." /><small>Los cambios generan una nueva versión y pueden probarse antes de publicar.</small></label></div></article><article className="panel form-panel"><div className="panel-head"><div><h3>Identidad y comportamiento</h3><p>Define cómo piensa, responde y representa tu negocio.</p></div></div><div className="form-grid"><label><span>Nombre del agente</span><input defaultValue="Aurora Concierge" /></label><label><span>Rol principal</span><select defaultValue="Recepcionista y ventas"><option>Recepcionista y ventas</option><option>Agente de reservas</option></select></label><label className="full"><span>Objetivo</span><textarea defaultValue="Atender consultas, recomendar tratamientos, compartir contenido del catálogo y convertir conversaciones en reservas confirmadas." /></label><label className="full"><span>Tono de comunicación</span><div className="choice-row"><button className="active">Cálido</button><button>Profesional</button><button>Conciso</button><button>Entusiasta</button></div></label><label className="full range-label"><span>Creatividad de respuesta <b>{temperature}%</b></span><input type="range" min="0" max="100" value={temperature} onChange={event => setTemperature(Number(event.target.value))} /><small>Preciso y controlado <em>Flexible y natural</em></small></label></div></article><article className="panel form-panel"><div className="panel-head"><div><h3>Conocimiento asignado</h3><p>El agente solo puede consultar las bases autorizadas.</p></div><button className="link-btn">Administrar fuentes <ArrowRight size={14}/></button></div><div className="assigned-knowledge">{[["Servicios y precios","Siempre","148 fragmentos"],["Políticas de reservas","Automático","36 fragmentos"],["Protocolos de atención","Restringido","52 fragmentos"]].map((row,index)=><div key={row[0]}><span className={`source-icon source-${index}`}><FileText size={15}/></span><div><strong>{row[0]}</strong><small>{row[2]}</small></div><Pill tone={row[1]==="Restringido"?"amber":"purple"}>{row[1]}</Pill><button className="switch on"><i/></button></div>)}</div></article><article className="panel form-panel"><div className="panel-head"><div><h3>Herramientas activas</h3><p>Acciones que el agente puede ejecutar sin intervención.</p></div></div><div className="tools-list">{[[CalendarDays, "Consultar y crear reservas", "Lee disponibilidad y confirma citas"], [ImageIcon, "Enviar catálogo multimedia", "Busca fotos por intención y etiquetas"], [KanbanSquare, "Actualizar el CRM", "Crea contactos, etapas y seguimientos"], [UserRound, "Transferir a una persona", "Escala conversaciones sensibles"]].map(([Icon, title, desc], index) => { const ToolIcon = Icon as typeof CalendarDays; return <div className="tool-row" key={title as string}><span className={`tool-icon tool-${index}`}><ToolIcon size={18} /></span><div><strong>{title as string}</strong><p>{desc as string}</p></div><button className="switch on"><i /></button></div>; })}</div></article></div><aside className="agent-simulator"><div className="sim-header"><div><span><Bot size={17} /></span><div><strong>Simulador</strong><small>Prueba antes de publicar</small></div></div><button><MoreHorizontal size={17} /></button></div><div className="sim-chat"><div className="sim-welcome"><Sparkles size={18} /><strong>Conversación de prueba</strong><p>Escribe como si fueras un cliente.</p></div><div className="bubble incoming"><p>Hola, quiero algo para hidratar mi piel.</p></div><div className="sim-tool"><ImageIcon size={13} /> buscar_catalogo(“hidratación facial”)</div><div className="bubble outgoing"><div className="message-author"><span className="author-ai"><Bot size={11}/></span><strong>Aurora Concierge</strong><small>GPT-5 mini</small></div><p>¡Hola! Para hidratar profundamente, te recomiendo nuestro HydraFacial Deluxe. ✨</p><Image unoptimized width={320} height={200} src={media[0].image} alt="HydraFacial" /></div>{tests.map((message, index) => <div className="bubble incoming" key={index}><p>{message}</p></div>)}</div><div className="sim-compose"><input value={testMessage} onChange={event => setTestMessage(event.target.value)} placeholder="Escribe un mensaje de prueba…" /><button onClick={() => { if (testMessage.trim()) { setTests([...tests, testMessage.trim()]); setTestMessage(""); } }}><Send size={16} /></button></div></aside></section></div>;
}

function Knowledge() {
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow"><FileText size={14} /> Memoria del negocio</span><h2>Base de conocimiento</h2><p>La fuente de verdad que usan todos tus agentes.</p></div><div className="hero-actions"><button className="secondary-btn"><CloudUpload size={16} /> Subir archivo</button><button className="primary-btn"><Plus size={16} /> Nueva fuente</button></div></section><section className="knowledge-layout"><article className="panel"><div className="knowledge-summary"><div><span className="knowledge-orb"><FileText size={24} /></span><div><h3>Conocimiento sincronizado</h3><p>Última actualización hace 12 minutos</p></div></div><div className="knowledge-numbers"><span><b>148</b> fragmentos</span><span><b>24</b> fuentes</span><span><b>98%</b> cobertura</span></div></div><div className="source-table"><div className="table-head"><span>FUENTE</span><span>TIPO</span><span>ESTADO</span><span>ACTUALIZACIÓN</span><span /></div>{[["Servicios y precios", "Documento", "Sincronizado", "12 min"], ["Preguntas frecuentes", "Página web", "Sincronizado", "1 h"], ["Políticas de reservas", "Documento", "Sincronizado", "Ayer"], ["Protocolos de atención", "Manual", "Revisar", "3 días"]].map((row, index) => <div className="table-row" key={row[0]}><span><i className={`source-icon source-${index}`}><FileText size={15} /></i><strong>{row[0]}</strong></span><span>{row[1]}</span><span><Pill tone={row[2] === "Revisar" ? "amber" : "green"}>{row[2]}</Pill></span><span>{row[3]}</span><button><MoreHorizontal size={16} /></button></div>)}</div></article><aside className="panel coverage-card"><div className="panel-head"><div><h3>Cobertura por tema</h3><p>Preguntas que la IA puede resolver</p></div></div>{[["Tratamientos y servicios", 96], ["Precios y promociones", 91], ["Reservas y horarios", 100], ["Políticas y pagos", 74]].map(([name, value]) => <div className="coverage-row" key={name as string}><span>{name}<b>{value}%</b></span><div><i style={{ width: `${value}%` }} /></div></div>)}<button className="outline-wide"><Sparkles size={15} /> Detectar vacíos de información</button></aside></section></div>;
}

function Automations() {
  const [active, setActive] = useState([true, true, true, false]);
  const automations = [["Seguimiento de reserva", "Si una reserva queda pendiente por 2 horas", "Enviar recordatorio personalizado", "42 ejecuciones"], ["Recuperación de lead", "Si no responde durante 24 horas", "Reabrir conversación con contexto", "18 ejecuciones"], ["Confirmación automática", "Al crear una nueva reserva", "Enviar resumen y ubicación", "127 ejecuciones"], ["Solicitud de reseña", "2 horas después de la cita", "Pedir valoración del servicio", "Pausada"]];
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow"><Zap size={14} /> Flujos automáticos</span><h2>Automatizaciones</h2><p>Seguimientos que convierten sin perder el toque humano.</p></div><button className="primary-btn"><Plus size={16} /> Crear automatización</button></section><section className="automation-grid">{automations.map((item, index) => <article className="panel automation-card" key={item[0]}><div className="automation-top"><span className={`automation-icon auto-${index}`}><Zap size={18} /></span><button className={`switch ${active[index] ? "on" : ""}`} onClick={() => setActive(active.map((value, i) => i === index ? !value : value))}><i /></button></div><h3>{item[0]}</h3><div className="flow-step"><small>CUANDO</small><strong>{item[1]}</strong></div><div className="flow-arrow">↓</div><div className="flow-step action"><small>ENTONCES</small><strong>{item[2]}</strong></div><footer><span><Activity size={14} /> {item[3]}</span><button>Editar <ChevronRight size={14} /></button></footer></article>)}</section></div>;
}

function Channels() {
  const [copied, setCopied] = useState(false);
  const snippet = '<script src="https://cdn.sinlimiteagent.com/widget.js" data-agent="aurora-concierge"></script>';
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow"><Globe2 size={14} /> Atención omnicanal</span><h2>Canales y widget</h2><p>El mismo agente, conocimiento e historial en cada canal autorizado.</p></div><button className="primary-btn"><Plus size={16} /> Conectar canal</button></section><section className="channel-grid">{[[MessageCircle,"WhatsApp Cloud API","+1 809 555 0142","Conectado","green"],[MessagesSquare,"Widget web","auroraclinic.com","Activo","purple"],[MessageCircle,"Instagram","@clinicaaurora","Revisión pendiente","amber"],[MessageCircle,"Facebook Messenger","Clínica Aurora","Disponible","blue"]].map(([Icon,title,account,status,tone])=>{const ChannelIcon=Icon as typeof MessageCircle;return <article className="panel channel-card" key={title as string}><div className="channel-top"><span className={`channel-icon channel-${tone}`}><ChannelIcon size={20}/></span><Pill tone={tone as string}>{status as string}</Pill></div><h3>{title as string}</h3><p>{account as string}</p><div className="channel-capabilities"><span><Check size={12}/> Mensajes y multimedia</span><span><Check size={12}/> IA + intervención humana</span><span><Check size={12}/> Historial unificado</span></div><button className="secondary-btn">Configurar</button></article>})}</section><section className="channel-detail-grid"><article className="panel widget-panel"><div className="panel-head"><div><h3>Widget listo para publicar</h3><p>Inserta este agente en cualquier sitio web autorizado.</p></div><Pill tone="green"><i/> Activo</Pill></div><div className="widget-preview"><div className="widget-window"><header><span className="brand-mark mini"><MessageCircle size={14}/></span><div><strong>Aurora Concierge</strong><small><i/> En línea</small></div></header><div className="widget-body"><span>¡Hola! Soy el asistente de Clínica Aurora. ¿En qué puedo ayudarte?</span><button>Ver tratamientos</button><button>Agendar una cita</button></div><footer>Escribe tu mensaje… <Send size={14}/></footer></div></div><div className="code-snippet"><code>{snippet}</code><button onClick={()=>setCopied(true)}>{copied?"Copiado":"Copiar código"}</button></div></article><article className="panel social-publisher"><div className="panel-head"><div><h3>Contenido y campañas</h3><p>Publicación con aprobación humana</p></div><Pill tone="purple">Módulo Pro</Pill></div><div className="publisher-card"><span className="publisher-date"><b>20</b> AGO</span><div><strong>Campaña HydraFacial</strong><p>Instagram Reel · Facebook Page</p><span>#HydraFacial #PielRadiante</span></div><Pill tone="amber">En aprobación</Pill></div><div className="publisher-card"><span className="publisher-date"><b>22</b> AGO</span><div><strong>Agenda de fin de semana</strong><p>Instagram Post · Historia</p><span>Respuestas vinculadas al contenido</span></div><Pill tone="blue">Programada</Pill></div><button className="outline-wide"><Plus size={15}/> Crear publicación</button></article></section></div>;
}

function Integrations() {
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow"><ArrowLeftRight size={14} /> Herramientas seguras</span><h2>Integraciones</h2><p>Conecta APIs, bases de datos y sistemas externos sin exponer credenciales a los agentes.</p></div><button className="primary-btn"><Plus size={16} /> Nueva integración</button></section><section className="integration-grid">{[[CalendarDays,"Google Calendar","Disponibilidad y eventos","Conectada","green"],[Building2,"Zoho Books","Clientes, cotizaciones y pagos","Conectada","green"],[ArrowLeftRight,"API personalizada","Inventario Clínica Aurora","Probando","amber"],[Globe2,"Webhook saliente","Eventos CRM y reservas","Activo","blue"],[ShieldCheck,"Pasarela de pagos","Enlaces y validación","Disponible","purple"],[FileText,"Base de datos externa","Consultas SQL controladas","Disponible","neutral"]].map(([Icon,title,desc,status,tone])=>{const IntegrationIcon=Icon as typeof CalendarDays;return <article className="panel integration-card" key={title as string}><span className={`integration-icon integration-${tone}`}><IntegrationIcon size={19}/></span><div><h3>{title as string}</h3><p>{desc as string}</p><div><Pill tone={tone as string}>{status as string}</Pill><span>Permisos por herramienta</span></div></div><button className="icon-btn"><ChevronRight size={17}/></button></article>})}</section><section className="panel integration-security"><div><ShieldCheck size={24}/></div><div><h3>Ejecución controlada y auditable</h3><p>Cada herramienta define operaciones de lectura o escritura, límites, aprobaciones, tiempos de espera, reintentos y registro completo por empresa.</p></div><div className="security-tags"><Pill tone="green">Credenciales cifradas</Pill><Pill tone="purple">Aislamiento por tenant</Pill><Pill tone="blue">Aprobación humana</Pill></div></section></div>;
}

function ModulesPlans() {
  const [enabled, setEnabled] = useState([true,true,true,true,false,true]);
  const modules = [["Audio y notas de voz","Transcripción, comprensión y respuesta"],["Visión e imágenes","OCR, análisis y acciones multimodales"],["Base de conocimiento","Documentos, pgvector y búsqueda híbrida"],["Widget web","Chatbot embebible con el mismo agente"],["Publicador social","Posts, reels, captions y aprobación"],["Subagentes","Coordinación y delegación especializada"]];
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow"><SlidersHorizontal size={14} /> Entitlements y límites</span><h2>Módulos y planes</h2><p>Activa capacidades por plan, empresa, usuario, agente y canal.</p></div><button className="primary-btn">Guardar configuración</button></section><section className="plan-summary"><article className="panel active-plan"><span>PLAN ACTUAL</span><h3>Pro Omnicanal</h3><p>Clínica Aurora · 12 usuarios · 3 agentes</p><div><b>8,420</b><span>/ 12,000 mensajes</span></div></article><article className="panel plan-limits"><div><span>Usuarios</span><strong>12 / 25</strong></div><div><span>Agentes IA</span><strong>3 / 10</strong></div><div><span>Almacenamiento</span><strong>18 / 50 GB</strong></div><div><span>Canales</span><strong>3 / 5</strong></div></article></section><section className="module-layout"><article className="panel module-list"><div className="panel-head"><div><h3>Capacidades de Clínica Aurora</h3><p>Excepciones de la empresa sobre el plan contratado.</p></div><Pill tone="purple">Pro Omnicanal</Pill></div>{modules.map((module,index)=><div className="module-row" key={module[0]}><span className={`module-symbol module-${index}`}><Check size={15}/></span><div><strong>{module[0]}</strong><p>{module[1]}</p></div><span className="scope-pill">Empresa + agentes</span><button className={`switch ${enabled[index]?"on":""}`} onClick={()=>setEnabled(enabled.map((value,i)=>i===index?!value:value))}><i/></button></div>)}</article><aside className="panel entitlement-order"><div className="panel-head"><div><h3>Orden de permisos</h3><p>La regla más específica prevalece.</p></div></div>{[["1","Plan","Define disponibilidad y cuotas máximas"],["2","Empresa","Activa excepciones autorizadas"],["3","Rol y usuario","Controla acceso a pantallas y acciones"],["4","Agente y canal","Restringe capacidades operativas"]].map(row=><div className="entitlement-step" key={row[0]}><span>{row[0]}</span><div><strong>{row[1]}</strong><p>{row[2]}</p></div></div>)}</aside></section></div>;
}

function Analytics() {
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow"><BarChart3 size={14} /> Inteligencia de negocio</span><h2>Analítica</h2><p>Rendimiento de conversaciones, reservas y ventas.</p></div><div className="hero-actions"><button className="secondary-btn"><CalendarDays size={16} /> 1–16 agosto</button><button className="secondary-btn">Exportar</button></div></section><section className="metrics-grid"><Metric label="Ingresos atribuidos" value="RD$ 428K" detail="↑ 24% vs. período anterior" icon={BarChart3} tone="green" /><Metric label="Conversión a reserva" value="22.3%" detail="↑ 3.8 puntos" icon={CalendarDays} tone="purple" /><Metric label="Satisfacción" value="4.8/5" detail="126 conversaciones evaluadas" icon={Sparkles} tone="blue" /><Metric label="Escalamiento humano" value="13%" detail="↓ 4% este mes" icon={UsersRound} tone="orange" /></section><section className="analytics-grid"><article className="panel line-panel"><div className="panel-head"><div><h3>Reservas generadas por IA</h3><p>Acumulado diario</p></div><Pill tone="green">+32%</Pill></div><div className="line-chart"><div className="line-grid">{[0,1,2,3].map(i => <i key={i} />)}</div><svg viewBox="0 0 700 220" preserveAspectRatio="none"><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6d4aff" stopOpacity=".28"/><stop offset="100%" stopColor="#6d4aff" stopOpacity="0"/></linearGradient></defs><path d="M0 190 C70 180 90 148 150 156 S240 105 300 120 S400 70 455 88 S550 42 610 56 S670 30 700 22 L700 220 L0 220 Z" fill="url(#area)"/><path d="M0 190 C70 180 90 148 150 156 S240 105 300 120 S400 70 455 88 S550 42 610 56 S670 30 700 22" fill="none" stroke="#6d4aff" strokeWidth="4" strokeLinecap="round"/><circle cx="610" cy="56" r="6" fill="#fff" stroke="#6d4aff" strokeWidth="4"/></svg><div className="line-labels"><span>1 ago</span><span>4 ago</span><span>8 ago</span><span>12 ago</span><span>16 ago</span></div></div></article><article className="panel intent-panel"><div className="panel-head"><div><h3>Principales intenciones</h3><p>Qué preguntan tus clientes</p></div></div>{[["Reservar una cita", 38, "purple"], ["Consultar precios", 26, "blue"], ["Ver servicios", 18, "green"], ["Cambiar reserva", 11, "orange"], ["Hablar con alguien", 7, "gray"]].map(([name, value, color]) => <div className="intent-row" key={name as string}><span>{name}<b>{value}%</b></span><div><i className={color as string} style={{ width: `${Number(value) * 2.4}%` }} /></div></div>)}</article></section></div>;
}

function SimpleView({ type }: { type: "equipo" | "configuracion" }) {
  const isTeam = type === "equipo";
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow">{isTeam ? <><UsersRound size={14} /> Colaboración</> : <><Settings size={14} /> Preferencias</>}</span><h2>{isTeam ? "Equipo" : "Configuración"}</h2><p>{isTeam ? "Personas, roles y disponibilidad para intervención humana." : "Canales, negocio, agenda e integraciones."}</p></div><button className="primary-btn"><Plus size={16} /> {isTeam ? "Invitar persona" : "Conectar canal"}</button></section>{isTeam ? <section className="team-grid">{[["Andrea Rodríguez", "Administradora", "AR", "violet"], ["Natalia Cruz", "Especialista", "NC", "blue"], ["Samuel Reyes", "Ventas", "SR", "green"]].map(item => <article className="panel team-card" key={item[0]}><Avatar initials={item[2]} color={item[3]} /><div><h3>{item[0]}</h3><p>{item[1]}</p></div><Pill tone="green"><i /> Disponible</Pill><button><MoreHorizontal size={17} /></button></article>)}</section> : <section className="settings-grid">{[[Building2, "Datos del negocio", "Nombre, dirección, moneda y zona horaria"], [MessageCircle, "Canal de WhatsApp", "+1 809 555 0142 · Conectado"], [CalendarDays, "Agenda y disponibilidad", "Horarios, duración y capacidad"], [Bell, "Notificaciones", "Alertas, resúmenes y escalamiento"]].map(([Icon, title, desc]) => { const SettingIcon = Icon as typeof Building2; return <button className="panel setting-row" key={title as string}><span><SettingIcon size={19} /></span><div><strong>{title as string}</strong><p>{desc as string}</p></div><ChevronRight size={18} /></button>; })}</section>}</div>;
}

function Superadmin() {
  return <div className="page"><section className="hero-line compact"><div><span className="eyebrow danger"><ShieldCheck size={14} /> Consola de plataforma</span><h2>Superadministración</h2><p>Organizaciones, consumo, salud y permisos globales.</p></div><button className="primary-btn"><Plus size={16} /> Nueva organización</button></section><section className="metrics-grid"><Metric label="Organizaciones" value="28" detail="24 activas · 4 en prueba" icon={Building2} tone="purple" /><Metric label="Conversaciones / mes" value="84.2K" detail="68% del límite global" icon={MessageCircle} tone="blue" /><Metric label="Agentes activos" value="64" detail="99.96% disponibilidad" icon={Bot} tone="green" /><Metric label="MRR estimado" value="US$ 6,840" detail="↑ 14.2% mensual" icon={BarChart3} tone="orange" /></section><article className="panel org-panel"><div className="panel-head"><div><h3>Organizaciones</h3><p>Tenants y estado operativo</p></div><div className="inbox-search org-search"><Search size={15} /><input placeholder="Buscar organización" /></div></div><div className="source-table org-table"><div className="table-head"><span>ORGANIZACIÓN</span><span>VERTICAL</span><span>PLAN</span><span>USO</span><span>ESTADO</span></div>{[["Clínica Aurora", "Clínica", "Pro", "8,420 / 12K"], ["Casa Norte Realty", "Inmobiliaria", "Pro", "11,206 / 12K"], ["Marea Bistro", "Restaurante", "Starter", "3,180 / 5K"], ["AutoPrime RD", "Automotriz", "Pro", "6,912 / 12K"]].map((row, index) => <div className="table-row" key={row[0]}><span><Avatar initials={row[0].split(" ").map(v => v[0]).slice(0,2).join("")} color={["violet", "blue", "amber", "green"][index]} small /><strong>{row[0]}</strong></span><span>{row[1]}</span><span><Pill tone="purple">{row[2]}</Pill></span><span>{row[3]}</span><span><Pill tone="green"><i /> Activa</Pill></span></div>)}</div></article></div>;
}

function Modal({ type, close }: { type: "booking" | "catalog"; close: () => void }) {
  return <div className="modal-backdrop" onMouseDown={close}><div className="modal" onMouseDown={event => event.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">{type === "booking" ? <><CalendarDays size={14} /> Nueva reserva</> : <><ImageIcon size={14} /> Nuevo catálogo</>}</span><h2>{type === "booking" ? "Agendar una cita" : "Agregar contenido"}</h2></div><button aria-label="Cerrar modal" className="icon-btn" onClick={close}><X size={18} /></button></div>{type === "booking" ? <div className="modal-form"><label><span>Cliente</span><input placeholder="Buscar o crear contacto" defaultValue="María Valdez" /></label><label><span>Servicio</span><select><option>HydraFacial Deluxe</option><option>Limpieza profunda</option></select></label><div className="two-fields"><label><span>Fecha</span><input type="date" defaultValue="2026-08-20" /></label><label><span>Hora</span><input type="time" defaultValue="15:30" /></label></div><label><span>Notas</span><textarea placeholder="Detalles para el equipo…" /></label></div> : <div className="modal-form"><div className="upload-zone"><CloudUpload size={25} /><strong>Arrastra fotos o videos</strong><p>PNG, JPG o MP4 · hasta 25 MB</p><button className="secondary-btn">Seleccionar archivos</button></div><label><span>Nombre</span><input placeholder="Ej. Apartamento Piantini 302" /></label><div className="two-fields"><label><span>Categoría</span><select><option>Tratamiento</option><option>Propiedad</option><option>Plato</option></select></label><label><span>Precio</span><input placeholder="RD$ 0.00" /></label></div></div>}<div className="modal-footer"><button className="secondary-btn" onClick={close}>Cancelar</button><button className="primary-btn" onClick={close}>{type === "booking" ? "Crear y confirmar" : "Agregar al catálogo"}</button></div></div></div>;
}

export default function Home() {
  const [view, setView] = useState<View>("inicio");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modal, setModal] = useState<"booking" | "catalog" | null>(null);
  const [assignments, setAssignments] = useState<AssignmentMap>(() => Object.fromEntries(conversations.map(item => [item.id, item.assignee])));
  const titles = useMemo(() => ({ inicio: ["Inicio", "Panel general"], conversaciones: ["Conversaciones", "Bandeja omnicanal"], supervision: ["Supervisión", "Control y reasignación"], crm: ["CRM", "Pipeline comercial"], agenda: ["Agenda", "Reservas y disponibilidad"], catalogo: ["Catálogo", "Fotos, videos y servicios"], agente: ["Agente IA", "Prompt, modelo y herramientas"], conocimiento: ["Conocimiento", "Fuentes de información"], automatizaciones: ["Automatizaciones", "Seguimiento inteligente"], canales: ["Canales", "WhatsApp, web y redes"], integraciones: ["Integraciones", "APIs y sistemas externos"], modulos: ["Módulos y planes", "Capacidades y límites"], analitica: ["Analítica", "Resultados del negocio"], equipo: ["Equipo", "Usuarios y roles"], configuracion: ["Configuración", "Preferencias del negocio"], superadmin: ["Superadministración", "Consola de plataforma"] } as Record<View, string[]>), []);
  return (
    <main className="app-shell">
      <Sidebar active={view} setActive={setView} open={sidebarOpen} close={() => setSidebarOpen(false)} />
      <div className="main-shell">
        <Topbar title={titles[view][0]} subtitle={titles[view][1]} onMenu={() => setSidebarOpen(true)} />
        <div className={`content ${view === "conversaciones" ? "content-inbox" : ""}`}>
          {view === "inicio" && <Dashboard go={setView} />}
          {view === "conversaciones" && <Conversations assignments={assignments} setAssignments={setAssignments} />}
          {view === "supervision" && <Supervision assignments={assignments} setAssignments={setAssignments} openInbox={() => setView("conversaciones")} />}
          {view === "crm" && <CRM />}
          {view === "agenda" && <Agenda openModal={() => setModal("booking")} />}
          {view === "catalogo" && <Catalog openModal={() => setModal("catalog")} />}
          {view === "agente" && <Agent />}
          {view === "conocimiento" && <Knowledge />}
          {view === "automatizaciones" && <Automations />}
          {view === "canales" && <Channels />}
          {view === "integraciones" && <Integrations />}
          {view === "modulos" && <ModulesPlans />}
          {view === "analitica" && <Analytics />}
          {(view === "equipo" || view === "configuracion") && <SimpleView type={view} />}
          {view === "superadmin" && <Superadmin />}
        </div>
      </div>
      {modal && <Modal type={modal} close={() => setModal(null)} />}
    </main>
  );
}
