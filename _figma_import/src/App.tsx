import { useMemo, useState } from 'react'

type IconName =
  | 'shield'
  | 'lock'
  | 'eye'
  | 'eyeOff'
  | 'arrow'
  | 'grid'
  | 'pulse'
  | 'review'
  | 'rules'
  | 'report'
  | 'settings'
  | 'bell'
  | 'chevron'
  | 'search'
  | 'filter'
  | 'check'
  | 'x'
  | 'external'
  | 'trend'
  | 'clock'

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    shield: <><path d="M12 3 5 6v5c0 4.6 2.9 8.1 7 10 4.1-1.9 7-5.4 7-10V6l-7-3Z" /><path d="m9.5 12 1.7 1.7 3.8-4" /></>,
    lock: <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2" /></>,
    eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    eyeOff: <><path d="m3 3 18 18M10.6 6.2A10 10 0 0 1 12 6c6 0 9.5 6 9.5 6a14 14 0 0 1-2.1 2.8M6.4 6.5C4 8 2.5 12 2.5 12s3.5 6 9.5 6a9 9 0 0 0 2.2-.3M9.9 9.8a3 3 0 0 0 4.2 4.3" /></>,
    arrow: <><path d="M5 12h14M14 7l5 5-5 5" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    pulse: <path d="M3 12h4l2-7 4 14 2-7h6" />,
    review: <><path d="M6 4h12v16H6z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
    rules: <><path d="M4 6h10M4 12h16M10 18h10" /><circle cx="17" cy="6" r="2" /><circle cx="7" cy="18" r="2" /></>,
    report: <><path d="M5 3h10l4 4v14H5z" /><path d="M15 3v5h4M9 16v-3M12 16V9M15 16v-5" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a2 2 0 0 0 .4 2.2l.1.1-2.6 2.6-.1-.1a2 2 0 0 0-2.2-.4 2 2 0 0 0-1.2 1.8V21h-3.6v-.2A2 2 0 0 0 9 19a2 2 0 0 0-2.2.4l-.1.1-2.6-2.6.1-.1a2 2 0 0 0 .4-2.2A2 2 0 0 0 2.8 13H3V9h-.2A2 2 0 0 0 4.6 7.5a2 2 0 0 0-.4-2.2l-.1-.1 2.6-2.6.1.1A2 2 0 0 0 9 3.1 2 2 0 0 0 10.2 1H14v.2A2 2 0 0 0 15 3a2 2 0 0 0 2.2-.4l.1-.1 2.6 2.6-.1.1a2 2 0 0 0-.4 2.2A2 2 0 0 0 21.2 9H21v4h.2a2 2 0 0 0-1.8 2Z" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    chevron: <path d="m8 10 4 4 4-4" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    filter: <path d="M4 6h16M7 12h10M10 18h4" />,
    check: <path d="m5 12 4 4L19 6" />,
    x: <path d="M6 6l12 12M18 6 6 18" />,
    external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v6H5V6h6" /></>,
    trend: <><path d="m3 17 6-6 4 4 8-9" /><path d="M15 6h6v6" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  }
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand--compact' : ''}`}>
      <span className="brand-mark"><Icon name="shield" size={compact ? 19 : 22} /></span>
      <span className="brand-word">Flow<span>Shield</span></span>
      {!compact && <span className="brand-suite">Operations Suite</span>}
    </div>
  )
}

function LoginScreen() {
  const [visible, setVisible] = useState(false)
  const [environment, setEnvironment] = useState('Produção — Live')
  return (
    <section className="login-screen" id="login">
      <div className="grid-plane" />
      <div className="login-glow login-glow--one" />
      <div className="login-glow login-glow--two" />
      <div className="login-shell">
        <header className="login-header">
          <Brand />
          <div className="encrypted-badge"><span><Icon name="lock" size={13} /></span> 256-bit Encrypted Session</div>
        </header>
        <div className="login-card">
          <div className="login-kicker"><span className="live-dot" />AMBIENTE SEGURO · RBAC</div>
          <h1>Acesse o centro de operações</h1>
          <p className="login-subtitle">Autentique suas credenciais para monitorar e responder a riscos em tempo real.</p>
          <form onSubmit={(event) => event.preventDefault()}>
            <label className="field">
              <span>E-mail empresarial</span>
              <span className="input-wrap">
                <svg viewBox="0 0 24 24" className="field-icon"><path d="M4 6h16v12H4zM4 7l8 6 8-6" /></svg>
                <input type="email" defaultValue="ana.silva@flowbank.com.br" aria-label="E-mail empresarial" />
                <span className="verified"><Icon name="check" size={12} /></span>
              </span>
            </label>
            <label className="field">
              <span>Senha criptografada</span>
              <span className="input-wrap">
                <Icon name="lock" size={16} />
                <input type={visible ? 'text' : 'password'} defaultValue="flowshield-secure" aria-label="Senha criptografada" />
                <button className="input-action" type="button" aria-label={visible ? 'Ocultar senha' : 'Exibir senha'} onClick={() => setVisible(!visible)}>
                  <Icon name={visible ? 'eyeOff' : 'eye'} size={17} />
                </button>
              </span>
            </label>
            <label className="field">
              <span>Ambiente</span>
              <span className="input-wrap select-wrap">
                <span className={`environment-dot ${environment.startsWith('Homologação') ? 'environment-dot--stage' : ''}`} />
                <select value={environment} onChange={(event) => setEnvironment(event.target.value)} aria-label="Ambiente">
                  <option>Produção — Live</option>
                  <option>Homologação — Staging</option>
                </select>
                <Icon name="chevron" size={16} />
              </span>
            </label>
            <button className="primary-cta" type="submit">
              Autenticar e Acessar Backoffice <Icon name="arrow" size={18} />
            </button>
          </form>
          <div className="security-note"><Icon name="shield" size={15} /> Sua sessão será protegida por MFA e encerrada após 15 min de inatividade.</div>
        </div>
        <footer className="access-footer">
          <div><span className="access-icon"><Icon name="lock" size={14} /></span><p><strong>Controle de acesso baseado em perfis</strong><br />Permissões granulares e trilha de auditoria completa</p></div>
          <div className="role-list"><span>ANALISTA</span><i /><span>GESTOR</span><i /><span>AUDITOR</span></div>
        </footer>
      </div>
      <a className="scroll-cue" href="#dashboard"><span>VISÃO OPERACIONAL</span><i /></a>
    </section>
  )
}

const trafficPoints = '0,127 16,119 31,123 48,111 65,116 81,102 98,105 114,74 130,96 147,92 163,103 179,84 196,89 212,57 228,76 245,78 261,66 277,72 294,47 310,62 326,54 343,66 359,48 375,36 392,49 408,45 424,25 441,43 457,37 473,44 490,22 506,31 522,25 539,35 555,20 572,29 588,18 604,23 621,14 637,20 653,12 670,18'

function Sparkline({ color = 'green' }: { color?: 'green' | 'blue' }) {
  return <svg className={`sparkline sparkline--${color}`} viewBox="0 0 100 30" preserveAspectRatio="none"><path className="spark-area" d="M0 25 L0 21 L12 18 L24 22 L36 13 L48 15 L60 8 L72 12 L84 4 L100 7 L100 30 Z" /><path d="M0 21 L12 18 L24 22 L36 13 L48 15 L60 8 L72 12 L84 4 L100 7" /></svg>
}

function DashboardScreen() {
  const [range, setRange] = useState('24h')
  const nav = [
    ['grid', 'Visão Geral'],
    ['pulse', 'Transações'],
    ['review', 'Fila de Revisão', '12'],
    ['rules', 'Motor de Regras'],
    ['report', 'Relatórios'],
  ] as const
  return (
    <section className="ops-screen" id="dashboard">
      <aside className="sidebar">
        <div className="side-brand"><Brand compact /></div>
        <nav>
          <span className="nav-label">OPERAÇÕES</span>
          {nav.map(([icon, label, count], index) => <a href={index === 2 ? '#review' : '#dashboard'} className={index === 0 ? 'active' : ''} key={label}><Icon name={icon} size={18} /><span>{label}</span>{count && <b>{count}</b>}</a>)}
          <span className="nav-label nav-label--second">ADMINISTRAÇÃO</span>
          <a href="#dashboard"><Icon name="settings" size={18} /><span>Configurações</span></a>
        </nav>
        <div className="system-health">
          <div><span className="live-dot" /><strong>SISTEMAS OPERACIONAIS</strong></div>
          <p>Todos os serviços respondendo</p>
          <div className="health-bars"><i /><i /><i /><i /><i /><i /><i /><i /></div>
        </div>
        <div className="side-user">
          <span className="avatar">AS</span>
          <p><strong>Ana Silva</strong><small>Analista de Risco</small></p>
          <Icon name="chevron" size={15} />
        </div>
      </aside>
      <main className="dashboard-main">
        <header className="topbar">
          <div><span className="status-chip"><span className="live-dot" />LIVE</span><span className="topbar-separator" /><span className="topbar-time">Atualizado há 3s</span></div>
          <div className="topbar-actions">
            <div className="time-filter">{['1h', '24h', '7 dias'].map((item) => <button key={item} className={range === item ? 'active' : ''} onClick={() => setRange(item)}>{item === '1h' ? 'Última hora' : item}</button>)}</div>
            <button className="icon-button" aria-label="Notificações"><Icon name="bell" /><span className="notification-dot" /></button>
          </div>
        </header>
        <div className="dashboard-content">
          <div className="page-heading">
            <div><p className="eyebrow">CENTRAL DE MONITORAMENTO</p><h2>Visão geral de operações</h2><p>Acompanhe o desempenho da plataforma e o fluxo de decisões em tempo real.</p></div>
            <button className="export-button"><Icon name="external" size={16} /> Exportar relatório</button>
          </div>
          <div className="kpi-grid">
            <article className="kpi-card">
              <div className="kpi-top"><span>VAZÃO ATUAL</span><span className="metric-icon metric-icon--green"><Icon name="pulse" /></span></div>
              <div className="kpi-value">406,75 <small>RPS</small></div>
              <div className="kpi-bottom"><span className="positive"><Icon name="trend" size={13} /> 8,2%</span><span>vs. período anterior</span></div>
              <Sparkline />
            </article>
            <article className="kpi-card">
              <div className="kpi-top"><span>LATÊNCIA P95</span><span className="metric-icon metric-icon--blue"><Icon name="clock" /></span></div>
              <div className="kpi-value">405 <small>ms</small></div>
              <div className="kpi-bottom"><span className="sla-ok"><Icon name="check" size={11} /> SLA OK</span><span>meta &lt; 500ms</span></div>
              <div className="latency-track"><i /></div>
            </article>
            <article className="kpi-card">
              <div className="kpi-top"><span>TAXA DE APROVAÇÃO</span><span className="metric-icon metric-icon--green"><Icon name="check" /></span></div>
              <div className="kpi-value">98,4<small>%</small></div>
              <div className="kpi-bottom"><span className="positive"><Icon name="trend" size={13} /> 1,3%</span><span>últimas 24 horas</span></div>
              <Sparkline color="blue" />
            </article>
            <article className="kpi-card kpi-card--money">
              <div className="kpi-top"><span>VOL. FINANCEIRO PROTEGIDO</span><span className="metric-icon metric-icon--purple">R$</span></div>
              <div className="kpi-value"><small>R$</small> 4.250.000<sup>,00</sup></div>
              <div className="kpi-bottom"><span className="positive"><Icon name="trend" size={13} /> 12,6%</span><span>R$ 31,8 mi este mês</span></div>
            </article>
          </div>
          <div className="charts-grid">
            <article className="panel traffic-panel">
              <div className="panel-header"><div><h3>Tráfego em tempo real</h3><p>Requisições processadas por segundo (RPS)</p></div><div className="chart-legend"><span><i className="legend-line" />RPS</span><span><i className="legend-dot" />Média 382,4</span></div></div>
              <div className="chart-shell">
                <div className="y-axis"><span>600</span><span>450</span><span>300</span><span>150</span><span>0</span></div>
                <svg viewBox="0 0 670 150" preserveAspectRatio="none" className="traffic-chart">
                  <defs><linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#24d6a5" stopOpacity=".28" /><stop offset="100%" stopColor="#24d6a5" stopOpacity="0" /></linearGradient></defs>
                  <g className="chart-grid"><path d="M0 10H670M0 45H670M0 80H670M0 115H670M0 149H670" /></g>
                  <path className="traffic-area" d={`M${trafficPoints} L670,150 L0,150 Z`} />
                  <polyline className="traffic-line" points={trafficPoints} />
                  <circle cx="670" cy="18" r="4" className="chart-last-dot" />
                </svg>
                <div className="x-axis"><span>10:00</span><span>10:05</span><span>10:10</span><span>10:15</span><span>10:20</span><span>10:25</span><span>10:30</span></div>
              </div>
              <div className="chart-stats"><div><span>PICO</span><strong>584,2 <small>RPS</small></strong></div><div><span>MÉDIA</span><strong>382,4 <small>RPS</small></strong></div><div><span>MÍNIMO</span><strong>231,8 <small>RPS</small></strong></div><div className="stable"><span>STATUS</span><strong><i />ESTÁVEL</strong></div></div>
            </article>
            <article className="panel decision-panel">
              <div className="panel-header"><div><h3>Distribuição de decisões</h3><p>Últimas 24 horas</p></div><button className="more-button">•••</button></div>
              <div className="donut-wrap">
                <div className="donut"><div><strong>1,24 mi</strong><span>DECISÕES</span></div></div>
              </div>
              <div className="decision-list">
                <div><span className="decision-color approved" /><p><span>Aprovado</span><strong>1.140.800</strong></p><b>92%</b></div>
                <div><span className="decision-color blocked" /><p><span>Bloqueado</span><strong>62.000</strong></p><b>5%</b></div>
                <div><span className="decision-color pending" /><p><span>Fila de revisão</span><strong>37.200</strong></p><b>3%</b></div>
              </div>
              <a href="#review" className="panel-link">Ver análise completa <Icon name="arrow" size={15} /></a>
            </article>
          </div>
        </div>
      </main>
    </section>
  )
}

type ReviewItem = {
  id: string
  date: string
  time: string
  value: string
  score: number
  risk: 'ALTO' | 'MÉDIO'
  status: 'Pendente' | 'Em análise' | 'Concluído'
  pix: string
}

const initialRows: ReviewItem[] = [
  { id: 'TXN-9F2A7C81', date: '18 Jun 2025', time: '14:32:08', value: '18.740,00', score: 94, risk: 'ALTO', status: 'Pendente', pix: '***.892.430-**' },
  { id: 'TXN-3B8E1D46', date: '18 Jun 2025', time: '14:31:42', value: '8.290,50', score: 87, risk: 'ALTO', status: 'Em análise', pix: 'financeiro@acme.com' },
  { id: 'TXN-7C4F9A02', date: '18 Jun 2025', time: '14:30:19', value: '3.580,90', score: 73, risk: 'MÉDIO', status: 'Pendente', pix: '+55 ** *****-8124' },
  { id: 'TXN-1A6D5B93', date: '18 Jun 2025', time: '14:29:55', value: '12.100,00', score: 91, risk: 'ALTO', status: 'Pendente', pix: '***.104.758-**' },
  { id: 'TXN-8E2C4F17', date: '18 Jun 2025', time: '14:28:36', value: '1.845,75', score: 68, risk: 'MÉDIO', status: 'Em análise', pix: '2a5f7d...9c02' },
  { id: 'TXN-5D9B3A64', date: '18 Jun 2025', time: '14:27:11', value: '6.920,00', score: 82, risk: 'ALTO', status: 'Pendente', pix: '***.442.190-**' },
]

function ReviewScreen() {
  const [activeStatus, setActiveStatus] = useState('Todos')
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState(initialRows)
  const filteredRows = useMemo(() => rows.filter((row) => (activeStatus === 'Todos' || row.status === activeStatus) && (`${row.id} ${row.pix}`.toLowerCase().includes(query.toLowerCase()))), [rows, activeStatus, query])
  const updateStatus = (id: string, status: ReviewItem['status']) => setRows((current) => current.map((row) => row.id === id ? { ...row, status } : row))
  return (
    <section className="review-screen" id="review">
      <header className="review-topbar">
        <Brand compact />
        <div className="review-breadcrumb"><span>Operações</span><i>/</i><strong>Fila de Revisão</strong></div>
        <div className="review-user"><button className="icon-button"><Icon name="bell" /><span className="notification-dot" /></button><span className="avatar">AS</span><p><strong>Ana Silva</strong><small>Analista</small></p><Icon name="chevron" size={14} /></div>
      </header>
      <main className="review-main">
        <div className="page-heading review-heading">
          <div><p className="eyebrow">HUMAN-IN-THE-LOOP</p><h2>Fila de revisão manual</h2><p>Analise transações sinalizadas pelo motor preditivo e tome decisões com contexto explicável.</p></div>
          <div className="queue-summary"><span className="live-dot" /><p><strong>12 casos</strong> aguardando análise</p><i /><p>Tempo médio <strong>3m 42s</strong></p></div>
        </div>
        <div className="review-toolbar">
          <div className="status-tabs">
            {['Todos', 'Pendente', 'Em análise', 'Concluído'].map((status) => <button key={status} className={activeStatus === status ? 'active' : ''} onClick={() => setActiveStatus(status)}>{status}{status !== 'Todos' && <span>{status === 'Pendente' ? 12 : status === 'Em análise' ? 4 : 28}</span>}</button>)}
          </div>
          <div className="search-actions">
            <label className="search-box"><Icon name="search" size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar ID da transação ou Chave Pix..." /></label>
            <button className="filter-button"><Icon name="filter" size={16} /> Filtros <span>2</span></button>
          </div>
        </div>
        <div className="table-card">
          <div className="table-scroll">
            <table>
              <thead><tr><th><input type="checkbox" aria-label="Selecionar todos" /></th><th>ID TRANSAÇÃO</th><th>DATA / HORA</th><th>VALOR (R$)</th><th>SCORE PREDITIVO</th><th>NÍVEL DE RISCO</th><th>STATUS</th><th>AÇÕES RÁPIDAS</th></tr></thead>
              <tbody>
                {filteredRows.map((row) => <tr key={row.id}>
                  <td><input type="checkbox" aria-label={`Selecionar ${row.id}`} /></td>
                  <td><strong className="transaction-id">{row.id}</strong><span className="pix-key">PIX · {row.pix}</span></td>
                  <td><span className="date">{row.date}</span><span className="time">{row.time}</span></td>
                  <td><strong className="money">R$ {row.value}</strong></td>
                  <td><div className="score-cell"><strong className={row.score >= 80 ? 'score-high' : 'score-medium'}>{row.score}%</strong><div className="score-track"><i className={row.score >= 80 ? 'high' : 'medium'} style={{ width: `${row.score}%` }} /></div></div></td>
                  <td><span className={`risk-badge risk-badge--${row.risk === 'ALTO' ? 'high' : 'medium'}`}><i />{row.risk}</span></td>
                  <td><span className={`status status--${row.status.toLowerCase().replace(' ', '-')}`}><i />{row.status}</span></td>
                  <td><div className="row-actions">
                    <button className="approve" title="Aprovar" onClick={() => updateStatus(row.id, 'Concluído')}><Icon name="check" size={16} /></button>
                    <button className="block" title="Bloquear" onClick={() => updateStatus(row.id, 'Concluído')}><Icon name="x" size={16} /></button>
                    <button className="details">Ver detalhes <span>(XAI)</span><Icon name="arrow" size={14} /></button>
                  </div></td>
                </tr>)}
              </tbody>
            </table>
            {filteredRows.length === 0 && <div className="empty-state"><Icon name="search" size={22} /><strong>Nenhuma transação encontrada</strong><span>Ajuste os filtros ou tente uma nova busca.</span></div>}
          </div>
          <div className="table-footer"><p>Mostrando <strong>{filteredRows.length}</strong> de <strong>44</strong> transações</p><div className="pagination"><button disabled>‹</button><button className="active">1</button><button>2</button><button>3</button><span>…</span><button>8</button><button>›</button></div><label>Itens por página <select defaultValue="10"><option>10</option><option>25</option><option>50</option></select></label></div>
        </div>
        <div className="review-legend"><p><Icon name="shield" size={14} /> Todas as decisões são registradas na trilha de auditoria imutável.</p><div><span><i className="key-box">A</i>Aprovar</span><span><i className="key-box">B</i>Bloquear</span><span><i className="key-box">D</i>Detalhes</span></div></div>
      </main>
    </section>
  )
}

function ProductHeader({ current, parent = 'Operações' }: { current: string; parent?: string }) {
  return (
    <header className="review-topbar product-header">
      <Brand compact />
      <div className="review-breadcrumb"><span>{parent}</span><i>/</i><strong>{current}</strong></div>
      <div className="review-user"><button className="icon-button" aria-label="Notificações"><Icon name="bell" /><span className="notification-dot" /></button><span className="avatar">AS</span><p><strong>Ana Silva</strong><small>Analista</small></p><Icon name="chevron" size={14} /></div>
    </header>
  )
}

function TransactionDetailScreen() {
  const [decision, setDecision] = useState<'pending' | 'approved' | 'blocked'>('pending')
  const shapValues = [
    { label: 'Valor discrepante', value: .35, type: 'risk' },
    { label: 'IP geográfico suspeito', value: .28, type: 'risk' },
    { label: 'Velocidade transacional', value: .17, type: 'risk' },
    { label: 'Horário incomum', value: .09, type: 'risk' },
    { label: 'Dispositivo habitual', value: -.12, type: 'safe' },
    { label: 'Histórico do cliente', value: -.08, type: 'safe' },
  ]
  return (
    <section className="feature-screen xai-screen" id="transaction-detail">
      <ProductHeader current="Explicabilidade da Transação" />
      <main className="feature-main">
        <div className="transaction-context">
          <div><p className="eyebrow">ANÁLISE DE TRANSAÇÃO</p><h2>#TX-98421</h2></div>
          <i />
          <div><span>VALOR</span><strong>R$ 14.850,00</strong></div>
          <i />
          <div><span>CLIENTE</span><strong>Marcos Silva</strong></div>
          <div className={`held-status ${decision !== 'pending' ? `held-status--${decision}` : ''}`}><span />{decision === 'approved' ? 'TRANSAÇÃO APROVADA' : decision === 'blocked' ? 'HARD BLOCK CONFIRMADO' : 'RETIDO EM REVISÃO'}</div>
        </div>

        <div className="xai-layout">
          <div className="transaction-panel">
            <div className="section-title"><div><p className="eyebrow">CONTEXTO</p><h3>Dados da transação</h3></div><span className="risk-score-ring"><strong>86</strong><small>/100</small></span></div>
            <div className="detail-group">
              <p className="detail-label">IDENTIFICAÇÃO</p>
              <div className="detail-grid">
                <div><span>ID da transação</span><strong>TX-98421</strong></div>
                <div><span>Data e hora</span><strong>18 Jun 2025 · 14:41:08</strong></div>
                <div><span>Tipo</span><strong>Transferência Pix</strong></div>
                <div><span>Canal</span><strong>Mobile Banking</strong></div>
              </div>
            </div>
            <div className="detail-group">
              <p className="detail-label">ORIGEM & DESTINO</p>
              <div className="account-path">
                <div><span className="account-avatar">MS</span><p><small>ORIGEM</small><strong>Marcos Silva</strong><span>Ag. 0031 · Conta ••4821</span></p></div>
                <span className="path-line"><Icon name="arrow" size={15} /></span>
                <div><span className="account-avatar account-avatar--dest">RP</span><p><small>DESTINO</small><strong>Rafael Pereira</strong><span>Chave Pix · CPF</span></p></div>
              </div>
            </div>
            <div className="detail-group">
              <p className="detail-label">SINAIS DO DISPOSITIVO</p>
              <div className="signal-list">
                <div><span>IP de origem</span><strong className="danger-text">185.220.101.34</strong><b>São Paulo, BR</b></div>
                <div><span>Device ID</span><strong>8FB2-A91C-77D4</strong><b className="safe-text">Reconhecido</b></div>
                <div><span>Autenticação</span><strong>Biometria facial</strong><b className="safe-text">Válida</b></div>
              </div>
            </div>
            <div className="timeline">
              <p className="detail-label">LINHA DO TEMPO</p>
              <div><i className="done" /><span>14:41:08</span><p><strong>Transação recebida</strong><small>Gateway Pix</small></p></div>
              <div><i className="alert" /><span>14:41:09</span><p><strong>Score acima do limiar</strong><small>Motor preditivo · 86%</small></p></div>
              <div><i /><span>14:41:10</span><p><strong>Encaminhada para revisão</strong><small>Fila de alta prioridade</small></p></div>
            </div>
          </div>

          <div className="explain-panel">
            <div className="section-title shap-heading">
              <div><p className="eyebrow">EXPLAINABLE AI · SHAP</p><h3>Por que esta transação foi retida?</h3><span>Contribuição de cada variável para o score preditivo de risco.</span></div>
              <div className="model-pill"><span className="live-dot" />Modelo v4.8.2</div>
            </div>
            <div className="prediction-summary">
              <div><span>SCORE BASE</span><strong>0,17</strong></div><Icon name="arrow" size={16} /><div><span>CONTRIBUIÇÃO SHAP</span><strong className="danger-text">+0,69</strong></div><Icon name="arrow" size={16} /><div className="final-score"><span>SCORE FINAL</span><strong>0,86</strong></div>
            </div>
            <div className="shap-chart">
              <div className="shap-axis"><span>REDUZ RISCO</span><i /><span>AUMENTA RISCO</span></div>
              {shapValues.map((item) => (
                <div className="shap-row" key={item.label}>
                  <span>{item.label}</span>
                  <div className="shap-bar-zone">
                    <i className="shap-midline" />
                    <b className={`shap-bar shap-bar--${item.type}`} style={{ width: `${Math.abs(item.value) * 112}px` }} />
                  </div>
                  <strong className={item.type === 'risk' ? 'danger-text' : 'safe-text'}>{item.value > 0 ? '+' : ''}{item.value.toFixed(2)}</strong>
                </div>
              ))}
              <div className="shap-legend"><span><i className="risk" />Aumenta o risco</span><span><i className="safe" />Reduz o risco</span><small>Valores SHAP normalizados</small></div>
            </div>
            <div className="analyst-decision">
              <label><span>Justificativa da Decisão Humana do Analista <b>OBRIGATÓRIO</b></span><textarea defaultValue="Transação com valor 4,2x acima da média do cliente e origem de IP incompatível com o padrão geográfico habitual. Dispositivo reconhecido e biometria válida serão considerados na decisão final." /></label>
              <div className="decision-note"><Icon name="lock" size={14} />A justificativa e a decisão serão registradas na trilha imutável de auditoria.</div>
            </div>
            <div className="decision-bar">
              <div><span>DECISÃO HUMANA</span><p>Revise as evidências antes de concluir.</p></div>
              <button className="hard-block" onClick={() => setDecision('blocked')}><Icon name="x" size={16} />Confirmar Hard Block</button>
              <button className="approve-transaction" onClick={() => setDecision('approved')}><Icon name="check" size={16} />Aprovar Transação</button>
            </div>
          </div>
        </div>
      </main>
    </section>
  )
}

function ExpectedValueScreen() {
  const [valueThreshold, setValueThreshold] = useState(10000)
  const [scoreTolerance, setScoreTolerance] = useState(72)
  const [saved, setSaved] = useState(false)
  return (
    <section className="feature-screen value-screen" id="expected-value">
      <ProductHeader current="Expected Value Framework" parent="Motor de Decisão" />
      <main className="feature-main">
        <div className="page-heading">
          <div><p className="eyebrow">ESTRATÉGIA ECONÔMICA</p><h2>Expected Value Framework</h2><p>Parametrize decisões de risco equilibrando perda financeira, experiência e custo operacional.</p></div>
          <div className="framework-actions"><span className={saved ? 'save-state save-state--done' : 'save-state'}><i />{saved ? 'Alterações salvas' : 'Alterações não salvas'}</span><button className="save-framework" onClick={() => setSaved(true)}><Icon name="check" size={15} />Salvar configuração</button></div>
        </div>
        <div className="framework-layout">
          <div className="framework-main">
            <div className="panel matrix-card">
              <div className="section-title"><div><p className="eyebrow">MATRIZ DINÂMICA DE CUSTOS</p><h3>Política de decisão por quadrante</h3><span>Os limites atualizam a distribuição estimada em tempo real.</span></div><span className="version-badge">POLÍTICA v2.4</span></div>
              <div className="matrix-wrap">
                <div className="axis-label axis-label--y">SCORE PREDITIVO DE RISCO <Icon name="arrow" size={13} /></div>
                <div className="risk-matrix">
                  <div className="quadrant quadrant--critical"><span className="quad-code">Q1</span><div><strong>Alto Valor + Alto Risco</strong><p>Perda potencial elevada</p></div><select defaultValue="Hard Block"><option>Hard Block</option><option>Fila de Revisão</option><option>Aprovação Silenciosa</option></select><small>18,4% das transações</small></div>
                  <div className="quadrant quadrant--monitor"><span className="quad-code">Q2</span><div><strong>Baixo Valor + Alto Risco</strong><p>Risco controlado por valor</p></div><select defaultValue="Aprovação Silenciosa"><option>Hard Block</option><option>Fila de Revisão</option><option>Aprovação Silenciosa</option></select><small>11,2% das transações</small></div>
                  <div className="quadrant quadrant--review"><span className="quad-code">Q3</span><div><strong>Zona Neutra</strong><p>Incerteza preditiva</p></div><select defaultValue="Fila de Revisão"><option>Hard Block</option><option>Fila de Revisão</option><option>Aprovação Silenciosa</option></select><small>7,6% das transações</small></div>
                  <div className="quadrant quadrant--clear"><span className="quad-code">Q4</span><div><strong>Baixo Risco</strong><p>Experiência sem fricção</p></div><select defaultValue="Aprovar"><option>Aprovar</option><option>Fila de Revisão</option><option>Hard Block</option></select><small>62,8% das transações</small></div>
                </div>
                <div className="axis-label axis-label--x">VALOR MONETÁRIO (R$) <Icon name="arrow" size={13} /></div>
              </div>
            </div>
            <div className="thresholds">
              <article className="panel threshold-card">
                <div><span className="threshold-icon">R$</span><p><strong>Limiar de Corte por Valor</strong><small>Define o ponto de alto impacto financeiro.</small></p><output>R$ {valueThreshold.toLocaleString('pt-BR')}</output></div>
                <input type="range" min="1000" max="50000" step="500" value={valueThreshold} onChange={(event) => { setValueThreshold(Number(event.target.value)); setSaved(false) }} style={{ '--range-progress': `${((valueThreshold - 1000) / 49000) * 100}%` } as React.CSSProperties} />
                <div className="range-labels"><span>R$ 1.000</span><span>R$ 50.000</span></div>
              </article>
              <article className="panel threshold-card">
                <div><span className="threshold-icon threshold-icon--score">%</span><p><strong>Tolerância de Score</strong><small>Limiar mínimo para classificação de alto risco.</small></p><output>{scoreTolerance}%</output></div>
                <input type="range" min="40" max="95" value={scoreTolerance} onChange={(event) => { setScoreTolerance(Number(event.target.value)); setSaved(false) }} style={{ '--range-progress': `${((scoreTolerance - 40) / 55) * 100}%` } as React.CSSProperties} />
                <div className="range-labels"><span>40% permissivo</span><span>95% restritivo</span></div>
              </article>
            </div>
          </div>
          <aside className="simulation-card">
            <div className="simulation-header"><span><Icon name="pulse" size={17} /></span><div><p className="eyebrow">SIMULAÇÃO</p><h3>Impacto estimado</h3></div><b>LIVE</b></div>
            <div className="simulation-period"><span>BASE DA SIMULAÇÃO</span><strong>Últimos 30 dias · 37,2 mi transações</strong></div>
            <div className="impact-primary"><span>FALSOS POSITIVOS</span><strong>-14,2%</strong><p><Icon name="trend" size={13} />Redução estimada</p></div>
            <div className="impact-list">
              <div><span>Churn projetado</span><strong className="safe-text">-14,2%</strong><i className="mini-meter"><b style={{ width: '68%' }} /></i></div>
              <div><span>Perda evitada</span><strong>R$ 2,8 mi</strong><i className="mini-meter"><b style={{ width: '82%' }} /></i></div>
              <div><span>Casos para revisão</span><strong>-8.420</strong><i className="mini-meter"><b style={{ width: '55%' }} /></i></div>
              <div><span>Conversão aprovada</span><strong className="safe-text">+1,8 p.p.</strong><i className="mini-meter"><b style={{ width: '74%' }} /></i></div>
            </div>
            <div className="cost-projection">
              <div><span>CUSTO ATUAL</span><strong>R$ 4,12 mi</strong></div><Icon name="arrow" size={15} /><div><span>CUSTO PROJETADO</span><strong>R$ 3,31 mi</strong></div>
            </div>
            <div className="simulation-disclaimer"><Icon name="clock" size={13} />Projeção calculada com intervalo de confiança de 95%.</div>
          </aside>
        </div>
      </main>
    </section>
  )
}

const whitelistRows = [
  ['Chave Pix', 'financeiro@flowbank.com', 'Conta corporativa verificada', 'Carlos Mendes', 'Sem expiração'],
  ['CPF', '***.428.190-**', 'Cliente private banking', 'Ana Silva', '31 Dez 2025'],
  ['IP', '172.16.24.80', 'Gateway parceiro autorizado', 'Sistema', 'Sem expiração'],
  ['Cartão', '•••• •••• •••• 4829', 'Cartão diretoria executiva', 'Beatriz Lima', '30 Set 2025'],
]
const blacklistRows = [
  ['Chave Pix', 'fraude@conta-mail.com', 'Conta vinculada a chargebacks', 'Ana Silva', '18 Dez 2025'],
  ['CPF', '***.711.843-**', 'Fraude confirmada · BO 98341', 'Rafael Costa', 'Sem expiração'],
  ['IP', '185.220.101.34', 'Proxy associado a ataques', 'Motor Automático', '18 Jul 2025'],
  ['Cartão', '•••• •••• •••• 9912', 'Múltiplas tentativas inválidas', 'Juliana Reis', '30 Jun 2025'],
  ['Chave Pix', '+55 ** *****-1098', 'Dispositivo comprometido', 'Ana Silva', '18 Set 2025'],
]

function RestrictionListsScreen() {
  const [activeList, setActiveList] = useState<'Whitelist' | 'Blacklist'>('Blacklist')
  const [modalOpen, setModalOpen] = useState(true)
  const rows = activeList === 'Whitelist' ? whitelistRows : blacklistRows
  return (
    <section className="feature-screen lists-screen" id="restriction-lists">
      <ProductHeader current="Listas de Restrição" parent="Administração" />
      <main className="feature-main">
        <div className="page-heading">
          <div><p className="eyebrow">GOVERNANÇA & CONTROLE</p><h2>Gestão de listas de restrição</h2><p>Gerencie exceções, entidades permitidas e bloqueios aplicados pelo motor de decisão.</p></div>
          <button className="add-entry" onClick={() => setModalOpen(true)}>+ Adicionar Nova Entrada</button>
        </div>
        <div className="list-tabs">
          <button className={activeList === 'Whitelist' ? 'active' : ''} onClick={() => setActiveList('Whitelist')}><span className="list-tab-icon allow"><Icon name="check" size={14} /></span><p><strong>Whitelist</strong><small>Entidades permitidas</small></p><b>{whitelistRows.length}</b></button>
          <button className={activeList === 'Blacklist' ? 'active' : ''} onClick={() => setActiveList('Blacklist')}><span className="list-tab-icon deny"><Icon name="x" size={14} /></span><p><strong>Blacklist</strong><small>Entidades bloqueadas</small></p><b>{blacklistRows.length}</b></button>
        </div>
        <div className="list-toolbar">
          <label className="search-box"><Icon name="search" size={17} /><input placeholder="Buscar por valor, motivo ou operador..." /></label>
          <div><button className="filter-button"><Icon name="filter" size={15} />Tipo: Todos</button><button className="filter-button"><Icon name="clock" size={15} />Expiração</button><button className="export-button"><Icon name="external" size={15} />Exportar CSV</button></div>
        </div>
        <div className="table-card restriction-table">
          <div className="table-scroll">
            <table>
              <thead><tr><th><input type="checkbox" aria-label="Selecionar todos" /></th><th>TIPO</th><th>VALOR CADASTRADO</th><th>MOTIVO</th><th>INSERIDO POR</th><th>DATA DE INCLUSÃO</th><th>EXPIRAÇÃO</th><th /></tr></thead>
              <tbody>{rows.map((row, index) => <tr key={row[1]}>
                <td><input type="checkbox" aria-label={`Selecionar ${row[1]}`} /></td>
                <td><span className={`entity-type entity-type--${index % 4}`}><Icon name={index % 4 === 2 ? 'pulse' : index % 4 === 1 ? 'review' : 'lock'} size={13} />{row[0]}</span></td>
                <td><strong className="entity-value">{row[1]}</strong></td>
                <td><span className="reason">{row[2]}</span></td>
                <td><div className="operator"><span>{row[3].split(' ').map((name) => name[0]).join('').slice(0,2)}</span><p><strong>{row[3]}</strong><small>{row[3] === 'Motor Automático' ? 'Sistema' : 'Operador N2'}</small></p></div></td>
                <td><span className="date">18 Jun 2025</span><span className="time">14:{32 - index}:08</span></td>
                <td><span className={row[4] === 'Sem expiração' ? 'no-expiry' : 'expiry'}><i />{row[4]}</span></td>
                <td><button className="more-button" aria-label="Mais ações">•••</button></td>
              </tr>)}</tbody>
            </table>
          </div>
          <div className="table-footer"><p>Exibindo <strong>{rows.length}</strong> entradas ativas</p><div className="pagination"><button disabled>‹</button><button className="active">1</button><button>2</button><button>›</button></div><p>Última atualização: <strong>há 2 minutos</strong></p></div>
        </div>
        <div className="list-audit"><Icon name="shield" size={15} /><div><strong>Listas sincronizadas com o motor de decisão</strong><span>Alterações são propagadas em até 30 segundos e registradas na auditoria.</span></div><span className="status-chip"><span className="live-dot" />SINCRONIZADO</span></div>
      </main>

      {modalOpen && <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Nova Entrada na Blacklist">
        <div className="entry-modal">
          <div className="modal-header"><div><span className="modal-shield"><Icon name="x" size={17} /></span><p><strong>Nova Entrada na Blacklist</strong><small>Bloqueie uma entidade no motor de decisão.</small></p></div><button onClick={() => setModalOpen(false)} aria-label="Fechar modal"><Icon name="x" size={18} /></button></div>
          <form onSubmit={(event) => { event.preventDefault(); setModalOpen(false) }}>
            <div className="modal-alert"><Icon name="shield" size={15} /><p><strong>Atenção: ação de alto impacto</strong><span>A entidade será bloqueada em todos os fluxos transacionais após a sincronização.</span></p></div>
            <label className="modal-field"><span>Tipo de Dado <b>*</b></span><div className="modal-input"><select defaultValue="Chave Pix"><option>Chave Pix</option><option>Cartão</option><option>Endereço IP</option><option>CPF</option></select><Icon name="chevron" size={15} /></div></label>
            <label className="modal-field"><span>Valor <b>*</b></span><div className="modal-input"><input placeholder="Digite a chave Pix que será bloqueada" /></div><small>Insira o valor completo. Os dados serão mascarados após o cadastro.</small></label>
            <label className="modal-field"><span>Motivação <b>*</b></span><textarea placeholder="Descreva o motivo do bloqueio e inclua evidências ou referências..." /><small>Essa informação ficará disponível na trilha de auditoria.</small></label>
            <label className="modal-field"><span>Data de Expiração</span><div className="modal-input"><input type="date" defaultValue="2025-12-18" /><Icon name="clock" size={15} /></div><label className="never-expire"><input type="checkbox" />Bloqueio sem data de expiração</label></label>
            <div className="modal-footer"><button type="button" onClick={() => setModalOpen(false)}>Cancelar</button><button type="submit"><Icon name="lock" size={14} />Adicionar à Blacklist</button></div>
          </form>
        </div>
      </div>}
    </section>
  )
}

const gatewaySeed = [
  { name: 'NovaCart Commerce', initials: 'NC', id: 'gtw_8F2A91C7', active: true, requests: '2.842.190', trend: '+12,4%', env: 'Produção' },
  { name: 'Atlas Marketplace', initials: 'AM', id: 'gtw_3D7B42E9', active: true, requests: '1.286.440', trend: '+5,8%', env: 'Produção' },
  { name: 'Vértice Pay', initials: 'VP', id: 'gtw_9C1E68A4', active: true, requests: '748.291', trend: '+18,1%', env: 'Produção' },
  { name: 'Lumière Store', initials: 'LS', id: 'gtw_5B4F20D8', active: false, requests: '—', trend: 'Inativo', env: 'Homologação' },
  { name: 'Brava Digital', initials: 'BD', id: 'gtw_2A6D77F1', active: true, requests: '384.820', trend: '-2,3%', env: 'Produção' },
]

function GatewaysScreen() {
  const [gateways, setGateways] = useState(gatewaySeed)
  const [keyOpen, setKeyOpen] = useState(true)
  const [copied, setCopied] = useState(false)
  const toggleGateway = (id: string) => setGateways((current) => current.map((gateway) => gateway.id === id ? { ...gateway, active: !gateway.active } : gateway))
  const copyKey = async () => {
    await navigator.clipboard?.writeText('flw_live_89f237a6e4c183b1977f20d948c62a31')
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }
  return (
    <section className="feature-screen gateways-screen" id="gateways">
      <ProductHeader current="Gateways & API Keys" parent="Integrações" />
      <main className="feature-main">
        <div className="page-heading">
          <div><p className="eyebrow">INTEGRAÇÕES B2B</p><h2>Gateways parceiros</h2><p>Gerencie clientes integrados, credenciais e tráfego de requisições da API FlowShield.</p></div>
          <button className="add-entry" onClick={() => setKeyOpen(true)}>+ Cadastrar Novo Gateway</button>
        </div>
        <div className="gateway-stats">
          <article><span className="metric-icon metric-icon--green"><Icon name="pulse" size={16} /></span><p><span>REQUISIÇÕES · 24H</span><strong>5,26 mi</strong><small className="safe-text">+9,7% vs. ontem</small></p></article>
          <article><span className="metric-icon metric-icon--blue"><Icon name="grid" size={16} /></span><p><span>GATEWAYS ATIVOS</span><strong>04</strong><small>de 05 cadastrados</small></p></article>
          <article><span className="metric-icon metric-icon--purple"><Icon name="clock" size={16} /></span><p><span>LATÊNCIA MÉDIA</span><strong>82 ms</strong><small className="safe-text">SLA dentro da meta</small></p></article>
          <article><span className="gateway-uptime"><i /></span><p><span>DISPONIBILIDADE</span><strong>99,998%</strong><small>últimos 30 dias</small></p></article>
        </div>
        <div className="list-toolbar gateway-toolbar">
          <label className="search-box"><Icon name="search" size={17} /><input placeholder="Buscar por cliente ou Gateway ID..." /></label>
          <div><button className="filter-button"><Icon name="filter" size={15} />Status: Todos</button><button className="export-button"><Icon name="external" size={15} />Documentação da API</button></div>
        </div>
        <div className="table-card restriction-table gateways-table">
          <div className="table-scroll">
            <table>
              <thead><tr><th>CLIENTE / E-COMMERCE</th><th>GATEWAY ID</th><th>AMBIENTE</th><th>STATUS</th><th>REQUISIÇÕES · 24H</th><th>ÚLTIMA ATIVIDADE</th><th>AÇÕES</th></tr></thead>
              <tbody>{gateways.map((gateway, index) => <tr key={gateway.id}>
                <td><div className="gateway-client"><span className={`client-logo client-logo--${index}`}>{gateway.initials}</span><p><strong>{gateway.name}</strong><small>Integração REST API</small></p></div></td>
                <td><span className="gateway-id">{gateway.id}</span></td>
                <td><span className={`environment-badge ${gateway.env === 'Homologação' ? 'environment-badge--stage' : ''}`}><i />{gateway.env}</span></td>
                <td><label className="toggle-control"><input type="checkbox" checked={gateway.active} onChange={() => toggleGateway(gateway.id)} /><span /><b>{gateway.active ? 'Ativo' : 'Inativo'}</b></label></td>
                <td><div className="request-volume"><strong>{gateway.requests}</strong><small className={gateway.trend.startsWith('+') ? 'safe-text' : gateway.trend.startsWith('-') ? 'danger-text' : ''}>{gateway.trend}</small></div></td>
                <td><span className="date">{gateway.active ? 'há 12 segundos' : 'há 14 dias'}</span><span className="time">{gateway.active ? '18 Jun 2025 · 14:42' : '04 Jun 2025 · 09:18'}</span></td>
                <td><div className="gateway-actions"><button title="Configurações"><Icon name="settings" size={14} /></button><button title="Gerar nova API Key" onClick={() => setKeyOpen(true)}><Icon name="lock" size={14} /></button><button aria-label="Mais ações">•••</button></div></td>
              </tr>)}</tbody>
            </table>
          </div>
          <div className="table-footer"><p>Exibindo <strong>5 gateways</strong> cadastrados</p><span className="api-health"><i />API pública operacional</span><p>Rate limit global: <strong>10.000 req/s</strong></p></div>
        </div>
      </main>
      {keyOpen && <div className="modal-overlay api-key-overlay" role="dialog" aria-modal="true" aria-label="Emissão de API Key">
        <div className="api-key-modal">
          <div className="api-key-success"><span><Icon name="check" size={20} /></span><div><p className="eyebrow">CREDENCIAL EMITIDA</p><h3>API Key gerada com sucesso</h3><small>Gateway NovaCart Commerce · Ambiente de Produção</small></div><button onClick={() => setKeyOpen(false)} aria-label="Fechar"><Icon name="x" size={18} /></button></div>
          <div className="one-time-warning"><Icon name="shield" size={16} /><p><strong>Esta chave será exibida uma única vez</strong><span>Copie e armazene o token em um cofre seguro. Não será possível recuperá-lo depois.</span></p></div>
          <div className="token-block"><div><span>API KEY · LIVE</span><strong>flw_live_89f237a6e4c183b1977f20d948c62a31</strong></div><button onClick={copyKey}><Icon name={copied ? 'check' : 'external'} size={15} />{copied ? 'Chave copiada' : 'Copiar Chave'}</button></div>
          <div className="hash-block"><span className="hash-icon">#</span><div><span>FINGERPRINT · SHA-256</span><strong>7f:8a:21:cc:09:4d:83:ae:91:b2:70:1e:44:68:fa:02</strong></div><span className="verified-hash"><Icon name="check" size={12} />VERIFICADO</span></div>
          <div className="key-meta"><div><span>CRIADA POR</span><strong>Ana Silva</strong></div><div><span>ESCOPO</span><strong>transactions:write</strong></div><div><span>EXPIRAÇÃO</span><strong>18 Jun 2026</strong></div></div>
          <div className="key-footer"><p><Icon name="lock" size={13} />O token é criptografado em repouso e auditado por uso.</p><button onClick={() => setKeyOpen(false)}>Concluído</button></div>
        </div>
      </div>}
    </section>
  )
}

function ModelPerformanceScreen() {
  const [model, setModel] = useState('XGBoost v2.4 · IEEE-CIS / PaySim')
  return (
    <section className="feature-screen model-screen" id="model-performance">
      <ProductHeader current="Performance & Drift" parent="Model Intelligence" />
      <main className="feature-main">
        <div className="page-heading model-heading">
          <div><p className="eyebrow">MODEL OBSERVABILITY</p><h2>Performance e drift analítico</h2><p>Monitore qualidade preditiva, estabilidade populacional e sinais de degradação.</p></div>
          <label className="model-selector"><span>MODELO ATIVO</span><div><span className="live-dot" /><select value={model} onChange={(event) => setModel(event.target.value)}><option>XGBoost v2.4 · IEEE-CIS / PaySim</option><option>LightGBM v1.9 · Produção</option><option>Ensemble v3.1 · Challenger</option></select><Icon name="chevron" size={15} /></div></label>
        </div>
        <div className="model-meta">
          <div><span>STATUS DO MODELO</span><strong className="safe-text"><i />OPERACIONAL</strong></div><div><span>ÚLTIMO TREINO</span><strong>12 Jun 2025 · 03:20</strong></div><div><span>DATASET DE VALIDAÇÃO</span><strong>8,42 mi amostras</strong></div><div><span>FEATURES ATIVAS</span><strong>148 variáveis</strong></div><div><span>JANELA DE ANÁLISE</span><strong>Últimos 7 dias</strong></div>
        </div>
        <div className="model-layout">
          <article className="panel pr-panel">
            <div className="section-title"><div><p className="eyebrow">QUALIDADE PREDITIVA</p><h3>Curva Precision–Recall</h3><span>Relação entre precisão e cobertura em diferentes thresholds.</span></div><div className="auc-score"><span>PR-AUC</span><strong>0.7348</strong><small className="safe-text">+0.021 vs. versão anterior</small></div></div>
            <div className="pr-chart-wrap">
              <div className="pr-y-label">PRECISION</div>
              <div className="pr-y-axis"><span>1.0</span><span>0.8</span><span>0.6</span><span>0.4</span><span>0.2</span><span>0.0</span></div>
              <svg className="pr-chart" viewBox="0 0 620 245" preserveAspectRatio="none">
                <defs><linearGradient id="prFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#57a9ff" stopOpacity=".22" /><stop offset="1" stopColor="#57a9ff" stopOpacity="0" /></linearGradient></defs>
                <g className="pr-grid"><path d="M0 0H620M0 49H620M0 98H620M0 147H620M0 196H620M0 244H620M0 0V245M124 0V245M248 0V245M372 0V245M496 0V245M619 0V245" /></g>
                <path className="pr-baseline" d="M0 220L620 55" />
                <path className="pr-area" d="M0 6 C40 8 78 17 108 31 C145 48 169 54 205 61 C254 72 282 91 320 104 C358 118 390 129 430 148 C475 170 512 190 548 213 C576 230 600 238 620 242 L620 245 L0 245 Z" />
                <path className="pr-line" d="M0 6 C40 8 78 17 108 31 C145 48 169 54 205 61 C254 72 282 91 320 104 C358 118 390 129 430 148 C475 170 512 190 548 213 C576 230 600 238 620 242" />
                <circle cx="320" cy="104" r="5" className="threshold-dot" /><line x1="320" y1="104" x2="320" y2="245" className="threshold-line" />
              </svg>
              <div className="pr-tooltip"><span>THRESHOLD 0.35</span><strong>Precision 0.81</strong><strong>Recall 0.74</strong></div>
              <div className="pr-x-axis"><span>0.0</span><span>0.2</span><span>0.4</span><span>0.6</span><span>0.8</span><span>1.0</span></div>
              <div className="pr-x-label">RECALL</div>
            </div>
            <div className="chart-legend pr-legend"><span><i className="legend-line legend-line--blue" />Modelo atual</span><span><i className="legend-dash" />Baseline aleatório</span><span><i className="legend-dot legend-dot--threshold" />Threshold operacional</span></div>
          </article>
          <article className="panel drift-panel">
            <div className="section-title"><div><p className="eyebrow">DATA DRIFT</p><h3>Population Stability Index</h3><span>Comparação com a população de treino.</span></div><span className="status-chip"><span className="live-dot" />ESTÁVEL</span></div>
            <div className="psi-gauge"><div><strong>0.04</strong><span>PSI SCORE</span></div></div>
            <div className="psi-scale"><span>0.00</span><span>0.10</span><span>0.25+</span></div>
            <div className="drift-status"><span><Icon name="check" size={15} /></span><p><strong>Modelo Estável · Sem Drift</strong><small>Distribuição dentro dos limites esperados.</small></p></div>
            <div className="drift-thresholds"><div><i className="stable" /><span>&lt; 0.10</span><strong>Estável</strong></div><div><i className="attention" /><span>0.10–0.25</span><strong>Atenção</strong></div><div><i className="critical" /><span>&gt; 0.25</span><strong>Retreinar</strong></div></div>
            <a href="#model-performance" className="panel-link">Analisar drift por feature <Icon name="arrow" size={14} /></a>
          </article>
        </div>
        <article className="panel confusion-panel">
          <div className="section-title"><div><p className="eyebrow">CLASSIFICAÇÃO</p><h3>Matriz de confusão</h3><span>Desempenho agregado no conjunto de validação.</span></div><div className="confusion-summary"><span>F1-SCORE <strong>0.782</strong></span><span>ACCURACY <strong>96.84%</strong></span><span>RECALL <strong>74.2%</strong></span></div></div>
          <div className="confusion-content">
            <div className="confusion-axis-y">VALOR REAL</div>
            <div className="confusion-grid">
              <div className="confusion-cell true-positive"><span>VERDADEIRO POSITIVO</span><strong>184.291</strong><small>74,2% dos positivos</small></div>
              <div className="confusion-cell false-negative"><span>FALSO NEGATIVO</span><strong>64.028</strong><small>25,8% dos positivos</small></div>
              <div className="confusion-cell false-positive"><span>FALSO POSITIVO</span><strong>82.415</strong><small>1,0% dos negativos</small></div>
              <div className="confusion-cell true-negative"><span>VERDADEIRO NEGATIVO</span><strong>8.089.266</strong><small>99,0% dos negativos</small></div>
            </div>
            <div className="confusion-axis-x">VALOR PREDITO <span>FRAUDE</span><span>LEGÍTIMA</span></div>
            <div className="matrix-insights"><div><span>SENSIBILIDADE</span><strong>74,2%</strong><small>Fraudes detectadas</small></div><div><span>ESPECIFICIDADE</span><strong>99,0%</strong><small>Legítimas aprovadas</small></div><div><span>PRECISÃO</span><strong>69,1%</strong><small>Alertas corretos</small></div></div>
          </div>
        </article>
      </main>
    </section>
  )
}

const auditRows = [
  { time: '2026-11-02 10:14:02', operator: 'Ana Silva', initials: 'AS', action: 'Alteração de Regra', entity: 'EVF_POLICY_024', ip: '10.42.18.201', severity: 'change', detail: 'Limiar de score atualizado na política Expected Value', oldValue: '0.50', newValue: '0.35' },
  { time: '2026-11-02 10:08:47', operator: 'Rafael Costa', initials: 'RC', action: 'Bloqueio Manual', entity: 'TX-98421', ip: '10.42.18.174', severity: 'block', detail: 'Hard Block confirmado após revisão XAI', oldValue: '"PENDING_REVIEW"', newValue: '"HARD_BLOCK"' },
  { time: '2026-11-02 09:52:19', operator: 'Ana Silva', initials: 'AS', action: 'Emissão de API Key', entity: 'gtw_8F2A91C7', ip: '10.42.18.201', severity: 'key', detail: 'Nova chave live emitida para NovaCart Commerce', oldValue: 'null', newValue: '"flw_live_••••••••a31"' },
  { time: '2026-11-02 09:31:08', operator: 'Beatriz Lima', initials: 'BL', action: 'Inclusão em Blacklist', entity: 'BLK-10842', ip: '10.42.21.055', severity: 'block', detail: 'Chave Pix incluída por fraude confirmada', oldValue: 'false', newValue: 'true' },
  { time: '2026-11-02 08:47:33', operator: 'Sistema', initials: 'SY', action: 'Rotação de Modelo', entity: 'XGB_MODEL_2.4', ip: '127.0.0.1', severity: 'system', detail: 'Modelo challenger promovido para produção', oldValue: '"v2.3"', newValue: '"v2.4"' },
]

function AuditLogsScreen() {
  const [expanded, setExpanded] = useState<number | null>(0)
  return (
    <section className="feature-screen audit-screen" id="audit-logs">
      <ProductHeader current="Trilha de Auditoria" parent="Conformidade" />
      <main className="feature-main">
        <div className="page-heading">
          <div><p className="eyebrow">COMPLIANCE & GOVERNANÇA</p><h2>Trilha de auditoria do sistema</h2><p>Registro cronológico, imutável e verificável de todas as ações críticas da plataforma.</p></div>
          <div className="audit-seal"><span><Icon name="shield" size={18} /></span><p><strong>LOG IMUTÁVEL</strong><small>SHA-256 · WORM Storage</small></p><i className="live-dot" /></div>
        </div>
        <div className="audit-filters">
          <label><span>PERÍODO</span><div><Icon name="clock" size={14} /><select defaultValue="Últimas 24 horas"><option>Últimas 24 horas</option><option>Últimos 7 dias</option><option>Últimos 30 dias</option></select><Icon name="chevron" size={14} /></div></label>
          <label><span>OPERADOR</span><div><Icon name="review" size={14} /><select defaultValue="Todos os usuários"><option>Todos os usuários</option><option>Ana Silva</option><option>Rafael Costa</option><option>Sistema</option></select><Icon name="chevron" size={14} /></div></label>
          <label><span>TIPO DE AÇÃO</span><div><Icon name="filter" size={14} /><select defaultValue="Todas as ações"><option>Todas as ações</option><option>Alteração de Regra</option><option>Bloqueio Manual</option><option>Emissão de Key</option></select><Icon name="chevron" size={14} /></div></label>
          <label className="audit-search"><span>BUSCAR</span><div><Icon name="search" size={14} /><input placeholder="Entidade, IP ou conteúdo..." /></div></label>
          <button className="filter-button">Limpar filtros</button>
          <button className="export-button"><Icon name="external" size={14} />Exportar evidências</button>
        </div>
        <div className="audit-stats"><span><strong>1.284</strong> eventos no período</span><i /><span><strong>06</strong> operadores ativos</span><i /><span><strong>100%</strong> integridade verificada</span><span className="audit-last-check"><Icon name="check" size={12} />Última verificação há 42s</span></div>
        <div className="audit-table-card">
          <div className="audit-table-head"><span>TIMESTAMP</span><span>OPERADOR</span><span>AÇÃO EXECUTADA</span><span>ENTIDADE AFETADA</span><span>ENDEREÇO IP</span><span>INTEGRIDADE</span><span /></div>
          {auditRows.map((row, index) => <div className={`audit-entry ${expanded === index ? 'expanded' : ''}`} key={row.time}>
            <button className="audit-row" onClick={() => setExpanded(expanded === index ? null : index)}>
              <span className="audit-timestamp"><strong>{row.time.split(' ')[0]}</strong><small>{row.time.split(' ')[1]} BRT</small></span>
              <span className="audit-operator"><i>{row.initials}</i><span><strong>{row.operator}</strong><small>{row.operator === 'Sistema' ? 'Serviço automático' : 'Operador N2'}</small></span></span>
              <span><b className={`audit-action audit-action--${row.severity}`}><i />{row.action}</b></span>
              <span className="audit-entity">{row.entity}</span>
              <span className="audit-ip">{row.ip}</span>
              <span className="integrity-ok"><Icon name="check" size={12} />VERIFICADO</span>
              <span className="audit-chevron"><Icon name="chevron" size={15} /></span>
            </button>
            {expanded === index && <div className="audit-detail">
              <div className="inspection-meta"><p><span>EVENTO</span><strong>{row.detail}</strong></p><p><span>EVENT ID</span><strong>evt_{98421 + index}_audit</strong></p><p><span>SESSION ID</span><strong>sess_7f2a•••91c</strong></p><span className="chain-status"><Icon name="lock" size={13} />HASH CHAIN VÁLIDA</span></div>
              <div className="diff-viewer">
                <div className="diff-header"><p><span>JSON DIFF VIEWER</span><strong>Alterações no payload</strong></p><span>application/json</span></div>
                <pre><code><span className="line-number">1</span> {'{'}{'\n'}<span className="diff-remove"><span className="line-number">2</span> -  "limiar_antigo": {row.oldValue},</span>{'\n'}<span className="diff-add"><span className="line-number">3</span> +  "limiar_novo": {row.newValue},</span>{'\n'}<span className="line-number">4</span>    "entidade": "{row.entity}",{'\n'}<span className="line-number">5</span>    "operador": "{row.operator}",{'\n'}<span className="line-number">6</span>    "timestamp": "{row.time}-03:00"{'\n'}<span className="line-number">7</span> {'}'}</code></pre>
              </div>
              <div className="event-hash"><span>SHA-256</span><strong>7a32f89c01e4b8a77d59f3c820ae94f0b37eaf62d415c82e91a4b5c8d77f{index}2a</strong><button><Icon name="external" size={13} />Copiar hash</button></div>
            </div>}
          </div>)}
          <div className="table-footer"><p>Exibindo <strong>5</strong> de <strong>1.284 eventos</strong></p><div className="pagination"><button disabled>‹</button><button className="active">1</button><button>2</button><button>3</button><span>…</span><button>257</button><button>›</button></div><label>Linhas <select defaultValue="25"><option>25</option><option>50</option><option>100</option></select></label></div>
        </div>
        <div className="audit-retention"><Icon name="lock" size={14} /><p><strong>Política de retenção regulatória</strong><span>Os registros são mantidos por 5 anos em armazenamento WORM, em conformidade com BACEN, LGPD e PCI DSS.</span></p><a href="#audit-logs">Ver política <Icon name="arrow" size={13} /></a></div>
      </main>
    </section>
  )
}

type AlertRule = {
  name: string
  condition: string
  channels: Array<'Webhook' | 'E-mail' | 'Telegram'>
  lastTrigger: string
  active: boolean
}

const initialAlertRules: AlertRule[] = [
  { name: 'Surto de Bloqueios Pix', condition: '% Bloqueios > 15% em 5 min', channels: ['Webhook', 'E-mail', 'Telegram'], lastTrigger: 'há 18 minutos', active: true },
  { name: 'Degradação de Latência', condition: 'Latência p99 > 800ms', channels: ['Webhook', 'E-mail'], lastTrigger: 'há 6 horas', active: true },
  { name: 'Pico de Tráfego API', condition: 'Disparo de RPS > 600', channels: ['Webhook', 'Telegram'], lastTrigger: 'Ontem · 23:41', active: true },
  { name: 'Volume Atípico Noturno', condition: 'Volume financeiro > R$ 2 mi', channels: ['E-mail'], lastTrigger: '28 Jun · 02:15', active: false },
]

function SurgeAlertsScreen() {
  const [rules, setRules] = useState(initialAlertRules)
  const [ruleName, setRuleName] = useState('Surto de Bloqueios Pix')
  const [condition, setCondition] = useState('% Bloqueios > 15% em 5 min')
  const [channels, setChannels] = useState({ Webhook: true, 'E-mail': true, Telegram: true })
  const [created, setCreated] = useState(false)
  const toggleRule = (index: number) => setRules((current) => current.map((rule, currentIndex) => currentIndex === index ? { ...rule, active: !rule.active } : rule))
  const createRule = (event: React.FormEvent) => {
    event.preventDefault()
    const activeChannels = (Object.keys(channels) as Array<keyof typeof channels>).filter((channel) => channels[channel]) as AlertRule['channels']
    setRules((current) => [{ name: ruleName || 'Novo gatilho operacional', condition, channels: activeChannels, lastTrigger: 'Nunca disparado', active: true }, ...current])
    setCreated(true)
    window.setTimeout(() => setCreated(false), 2200)
  }
  return (
    <section className="feature-screen alerts-screen" id="surge-alerts">
      <ProductHeader current="Alertas & Notificações" parent="Operações" />
      <main className="feature-main">
        <div className="page-heading">
          <div><p className="eyebrow">SURGE MONITORING</p><h2>Alertas e notificações de surto</h2><p>Crie gatilhos automáticos para detectar ataques, degradações e anomalias operacionais em tempo real.</p></div>
          <div className="alert-engine-status"><span className="alert-pulse"><i /></span><p><strong>MOTOR DE ALERTAS ATIVO</strong><small>12 sinais monitorados · latência 320ms</small></p><span className="status-chip"><span className="live-dot" />LIVE</span></div>
        </div>

        <form className="alert-builder" onSubmit={createRule}>
          <div className="alert-builder-header">
            <div><span className="builder-icon"><Icon name="bell" size={17} /></span><p><span className="eyebrow">NOVO GATILHO</span><strong>Criar novo gatilho de alerta</strong><small>Configure as condições e os destinos da notificação.</small></p></div>
            <span className="builder-step">CONFIGURAÇÃO · 01</span>
          </div>
          <div className="alert-form-grid">
            <label className="alert-field"><span>Nome da Regra <b>*</b></span><div><Icon name="rules" size={15} /><input value={ruleName} onChange={(event) => setRuleName(event.target.value)} placeholder="Ex: Surto de Bloqueios Pix" /></div><small>Use um nome descritivo para facilitar a identificação.</small></label>
            <label className="alert-field"><span>Condição de Disparo <b>*</b></span><div><Icon name="pulse" size={15} /><select value={condition} onChange={(event) => setCondition(event.target.value)}><option>% Bloqueios &gt; 15% em 5 min</option><option>Latência p99 &gt; 800ms</option><option>Disparo de RPS &gt; 600</option><option>Volume financeiro &gt; R$ 2 mi</option></select><Icon name="chevron" size={14} /></div><small>A condição será avaliada continuamente pelo motor.</small></label>
          </div>
          <div className="channel-section">
            <div className="channel-heading"><div><span>CANAIS DE NOTIFICAÇÃO</span><strong>Selecione um ou mais destinos</strong></div><p><Icon name="lock" size={12} />Credenciais armazenadas com criptografia AES-256</p></div>
            <div className="channel-grid">
              <article className={`channel-card ${channels.Webhook ? 'active' : ''}`}>
                <div className="channel-card-top"><span className="channel-icon channel-icon--webhook"><Icon name="external" size={17} /></span><p><strong>Webhook</strong><small>POST automático</small></p><label className="toggle-control"><input type="checkbox" checked={channels.Webhook} onChange={() => setChannels((current) => ({ ...current, Webhook: !current.Webhook }))} /><span /></label></div>
                <label><span>URL DO ENDPOINT</span><div><input disabled={!channels.Webhook} defaultValue="https://hooks.flowbank.com/risk-alerts" /><span className="endpoint-status"><i />200 OK</span></div></label>
              </article>
              <article className={`channel-card ${channels['E-mail'] ? 'active' : ''}`}>
                <div className="channel-card-top"><span className="channel-icon channel-icon--email">@</span><p><strong>E-mail</strong><small>Notificação prioritária</small></p><label className="toggle-control"><input type="checkbox" checked={channels['E-mail']} onChange={() => setChannels((current) => ({ ...current, 'E-mail': !current['E-mail'] }))} /><span /></label></div>
                <label><span>DESTINATÁRIOS</span><div><input disabled={!channels['E-mail']} defaultValue="risk-ops@flowbank.com.br" /><span className="recipient-count">+2</span></div></label>
              </article>
              <article className={`channel-card ${channels.Telegram ? 'active' : ''}`}>
                <div className="channel-card-top"><span className="channel-icon channel-icon--telegram"><Icon name="arrow" size={17} /></span><p><strong>Bot do Telegram</strong><small>Canal #risk-critical</small></p><label className="toggle-control"><input type="checkbox" checked={channels.Telegram} onChange={() => setChannels((current) => ({ ...current, Telegram: !current.Telegram }))} /><span /></label></div>
                <div className="telegram-inputs"><label><span>BOT TOKEN</span><div><input disabled={!channels.Telegram} type="password" defaultValue="82910432:AAGf8q2xp" /></div></label><label><span>CHAT ID</span><div><input disabled={!channels.Telegram} defaultValue="-1001892746" /></div></label></div>
              </article>
            </div>
          </div>
          <div className="alert-builder-footer">
            <p><Icon name="shield" size={14} />O gatilho entrará em operação imediatamente após a criação.</p>
            <button type="button" className="test-alert">Enviar alerta de teste</button>
            <button type="submit" className={created ? 'create-trigger create-trigger--done' : 'create-trigger'}><Icon name={created ? 'check' : 'bell'} size={15} />{created ? 'Gatilho criado' : 'Criar Gatilho de Alerta'}</button>
          </div>
        </form>

        <div className="active-alerts">
          <div className="active-alerts-header"><div><p className="eyebrow">AUTOMAÇÕES</p><h3>Regras de alertas ativas</h3><span>{rules.filter((rule) => rule.active).length} regras monitorando o ambiente de produção</span></div><div><label className="search-box"><Icon name="search" size={15} /><input placeholder="Buscar regra..." /></label><button className="filter-button"><Icon name="filter" size={14} />Todos os status</button></div></div>
          <div className="alert-rules-head"><span>NOME DA REGRA</span><span>CONDIÇÃO</span><span>CANAIS ATIVOS</span><span>ÚLTIMO DISPARO</span><span>STATUS</span><span /></div>
          {rules.map((rule, index) => <div className="alert-rule-row" key={`${rule.name}-${index}`}>
            <div className="rule-name"><span className={`rule-severity ${index === 0 ? 'critical' : index === 1 ? 'latency' : 'traffic'}`}><Icon name={index === 1 ? 'clock' : 'pulse'} size={15} /></span><p><strong>{rule.name}</strong><small>Alerta #{String(1042 + index).padStart(6, '0')}</small></p></div>
            <div className="rule-condition"><span>SE</span><strong>{rule.condition}</strong></div>
            <div className="channel-badges">{rule.channels.map((channel) => <span className={`channel-badge channel-badge--${channel.toLowerCase().replace('-', '')}`} key={channel}>{channel === 'E-mail' ? '@' : <Icon name={channel === 'Webhook' ? 'external' : 'arrow'} size={11} />}{channel}</span>)}</div>
            <div className="last-trigger"><i className={rule.lastTrigger === 'Nunca disparado' ? '' : 'triggered'} /><p><strong>{rule.lastTrigger}</strong><small>{rule.lastTrigger === 'Nunca disparado' ? 'Aguardando condição' : index === 0 ? '17,8% bloqueios detectados' : 'Incidente resolvido'}</small></p></div>
            <label className="toggle-control rule-toggle"><input type="checkbox" checked={rule.active} onChange={() => toggleRule(index)} /><span /><b>{rule.active ? 'ON' : 'OFF'}</b></label>
            <button className="more-button" aria-label="Mais ações">•••</button>
          </div>)}
          <div className="table-footer"><p><strong>{rules.length} regras</strong> configuradas</p><span className="api-health"><i />Avaliação contínua operacional</span><p>Próximo health check: <strong>em 18s</strong></p></div>
        </div>

        <section className="incident-history">
          <div className="incident-header"><div><span className="incident-icon"><Icon name="pulse" size={17} /></span><p><span className="eyebrow">ÚLTIMAS 48 HORAS</span><strong>Histórico de incidentes</strong></p></div><div className="incident-summary"><span><i className="critical" />2 críticos</span><span><i className="warning" />3 avisos</span><span><i className="resolved" />4 resolvidos</span></div></div>
          <div className="incident-timeline">
            <div className="timeline-axis"><span>AGORA</span><span>12H</span><span>24H</span><span>36H</span><span>48H</span></div>
            <div className="timeline-track">
              <i className="time-marker time-marker--1 critical"><span><strong>Surto Pix</strong><small>17,8% bloqueios</small></span></i>
              <i className="time-marker time-marker--2 warning"><span><strong>RPS elevado</strong><small>641 req/s</small></span></i>
              <i className="time-marker time-marker--3 resolved"><span><strong>Latência p99</strong><small>Resolvido em 8m</small></span></i>
              <i className="time-marker time-marker--4 warning"><span><strong>Volume atípico</strong><small>R$ 2,4 mi</small></span></i>
              <i className="time-marker time-marker--5 resolved"><span><strong>Gateway timeout</strong><small>Resolvido em 3m</small></span></i>
            </div>
          </div>
          <div className="current-incident"><span className="incident-radar"><i /></span><div><p><span>INCIDENTE EM OBSERVAÇÃO</span><strong>Surto de Bloqueios Pix · Região Sudeste</strong></p><small>Detectado há 18 min · Pico de 17,8% · 2.841 transações afetadas</small></div><div className="incident-progress"><span><i /></span><small>MITIGAÇÃO AUTOMÁTICA · 72%</small></div><button>Ver incidente <Icon name="arrow" size={13} /></button></div>
        </section>
      </main>
    </section>
  )
}

export default function App() {
  return <><LoginScreen /><DashboardScreen /><ReviewScreen /><TransactionDetailScreen /><ExpectedValueScreen /><RestrictionListsScreen /><GatewaysScreen /><ModelPerformanceScreen /><AuditLogsScreen /><SurgeAlertsScreen /></>
}
