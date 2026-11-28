import React from 'react'
import { AuthUser, hasPermission } from '../lib/api'

export type NavKey =
  | 'dashboard'
  | 'simulator'
  | 'review'
  | 'xai'
  | 'expected-value'
  | 'restrictions'
  | 'gateways'
  | 'mlops'
  | 'audit'
  | 'alerts'
  | 'users'

export type IconName =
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

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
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
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand--compact' : ''}`}>
      <span className="brand-mark"><Icon name="shield" size={compact ? 19 : 22} /></span>
      <span className="brand-word">Flow<span>Shield</span></span>
      {!compact && <span className="brand-suite">Operations Suite</span>}
    </div>
  )
}

export function Sparkline({ color = 'green' }: { color?: 'green' | 'blue' }) {
  return (
    <svg className={`sparkline sparkline--${color}`} viewBox="0 0 100 30" preserveAspectRatio="none">
      <path className="spark-area" d="M0 25 L0 21 L12 18 L24 22 L36 13 L48 15 L60 8 L72 12 L84 4 L100 7 L100 30 Z" />
      <path d="M0 21 L12 18 L24 22 L36 13 L48 15 L60 8 L72 12 L84 4 L100 7" />
    </svg>
  )
}

export function ProductHeader({ current, parent = 'Operações', user }: { current: string; parent?: string; user: AuthUser }) {
  const initials = user.nome.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()
  return (
    <header className="review-topbar product-header">
      <Brand compact />
      <div className="review-breadcrumb"><span>{parent}</span><i>/</i><strong>{current}</strong></div>
      <div className="review-user">
        <button className="icon-button" aria-label="Notificações"><Icon name="bell" /><span className="notification-dot" /></button>
        <span className="avatar">{initials}</span>
        <p><strong>{user.nome}</strong><small>{user.perfil}</small></p>
        <Icon name="chevron" size={14} />
      </div>
    </header>
  )
}

export function AppSidebar({
  user,
  active,
  pendingCount,
  onSelect,
  onLogout,
}: {
  user: AuthUser
  active: NavKey
  pendingCount: number
  onSelect: (key: NavKey) => void
  onLogout: () => void
}) {
  const ops: Array<{ key: NavKey; icon: IconName; label: string; badge?: number; perm?: string }> = [
    { key: 'dashboard', icon: 'grid', label: 'Visão Geral' },
    { key: 'simulator', icon: 'pulse', label: 'Simulador Real-Time' },
    { key: 'review', icon: 'review', label: 'Fila de Revisão', badge: pendingCount, perm: 'reviews:read' },
    { key: 'xai', icon: 'eye', label: 'Explicabilidade (XAI)', perm: 'reviews:read' },
    { key: 'alerts', icon: 'bell', label: 'Alertas de Surto', perm: 'alerts:read' },
  ]
  const gov: Array<{ key: NavKey; icon: IconName; label: string; perm?: string }> = [
    { key: 'expected-value', icon: 'rules', label: 'Expected Value', perm: 'dashboard:read' },
    { key: 'restrictions', icon: 'shield', label: 'Listas de Restrição', perm: 'dashboard:read' },
    { key: 'mlops', icon: 'trend', label: 'MLOps & Drift', perm: 'models:read' },
    { key: 'audit', icon: 'report', label: 'Auditoria LGPD', perm: 'audit:read' },
    { key: 'gateways', icon: 'lock', label: 'Gateways & Keys', perm: '*' },
    { key: 'users', icon: 'settings', label: 'Operadores & RBAC', perm: '*' },
  ]
  const initials = user.nome.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()

  return (
    <aside className="sidebar">
      <div className="side-brand" style={{ cursor: 'pointer' }} onClick={() => onSelect('dashboard')}><Brand compact /></div>
      <nav>
        <span className="nav-label">OPERAÇÕES</span>
        {ops.filter((i) => !i.perm || hasPermission(user, i.perm)).map((item) => (
          <a
            href={`#${item.key}`}
            key={item.key}
            className={active === item.key ? 'active' : ''}
            onClick={(e) => { e.preventDefault(); onSelect(item.key) }}
          >
            <Icon name={item.icon} size={18} />
            <span>{item.label}</span>
            {typeof item.badge === 'number' && item.badge > 0 && <b>{item.badge}</b>}
          </a>
        ))}
        <span className="nav-label nav-label--second">GOVERNANÇA & MLOPS</span>
        {gov.filter((i) => !i.perm || hasPermission(user, i.perm)).map((item) => (
          <a
            href={`#${item.key}`}
            key={item.key}
            className={active === item.key ? 'active' : ''}
            onClick={(e) => { e.preventDefault(); onSelect(item.key) }}
          >
            <Icon name={item.icon} size={18} />
            <span>{item.label}</span>
          </a>
        ))}
      </nav>
      <div className="system-health">
        <div><span className="live-dot" /><strong>SISTEMAS OPERACIONAIS</strong></div>
        <p>XGBoost PaySim & IEEE-CIS ativos</p>
        <div className="health-bars"><i /><i /><i /><i /><i /><i /><i /><i /></div>
      </div>
      <div className="side-user" title="Clique para sair" style={{ cursor: 'pointer' }} onClick={onLogout}>
        <span className="avatar">{initials}</span>
        <p><strong>{user.nome}</strong><small>{user.perfil} · Sair</small></p>
        <Icon name="external" size={14} />
      </div>
    </aside>
  )
}