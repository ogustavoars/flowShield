import React, { useEffect, useMemo, useState } from 'react'
import { apiFetch, formatBRL } from '../lib/api'
import { Icon, NavKey, Sparkline } from '../components/ui'

export function DashboardScreen({ onNavigate }: { onNavigate: (tab: NavKey) => void }) {
  const [data, setData] = useState<any>(null)
  const [alerts, setAlerts] = useState<any>(null)
  const [hours, setHours] = useState(24)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const [d, a] = await Promise.all([
        apiFetch(`/v1/observability/dashboard?hours=${hours}`),
        apiFetch('/v1/observability/alerts'),
      ])
      setData(d)
      setAlerts(a)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    const id = window.setInterval(load, 10000)
    return () => window.clearInterval(id)
  }, [hours])

  const k = data?.kpis || {}
  const total = Number(k.total_transacoes || 0)
  const approved = Number(k.approved || 0)
  const rejected = Number(k.rejected || 0)
  const analysis = Number(k.analysis || 0)
  const approvalRate = Number(k.approval_rate ?? (total ? (approved / total) * 100 : 0))
  const rejectionRate = Number(k.rejection_rate ?? (total ? (rejected / total) * 100 : 0))
  const analysisRate = Number(k.analysis_rate ?? (total ? (analysis / total) * 100 : 0))
  const rps = Number(k.rps ?? (hours > 0 ? total / (hours * 3600) : 0)).toFixed(2).replace('.', ',')
  const latency = Math.round(Number(k.avg_latency_ms || 0))
  const savedBRL = Number(k.perda_evitada_brl || 0)
  const volumeBRL = Number(k.volume_total_brl || 0)
  const [savedInt, savedDec] = savedBRL
    .toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .split(',')

  const series: any[] = data?.timeline || data?.series || data?.hourly_volume || []
  const { points, maxTick, labels } = useMemo(() => {
    const rawValues = series.map((item) => Number(item.total ?? item.count ?? item.transacoes ?? 0))
    const vals = rawValues.length >= 2 ? rawValues : [0, total]
    const peak = Math.max(...vals, 10)
    const stepX = 670 / Math.max(vals.length - 1, 1)
    const pts = vals
      .map((v, idx) => {
        const x = Math.round(idx * stepX)
        const y = Math.round(145 - (v / peak) * 128)
        return `${x},${y}`
      })
      .join(' ')
    const lbls =
      series.length >= 2
        ? [
            series[0]?.bucket || series[0]?.hora || 'Início',
            series[Math.floor(series.length / 2)]?.bucket || series[Math.floor(series.length / 2)]?.hora || 'Meio',
            series[series.length - 1]?.bucket || series[series.length - 1]?.hora || 'Agora',
          ]
        : ['Início da janela', '—', 'Agora']
    return { points: pts, maxTick: peak, labels: lbls }
  }, [series, total])

  const lastPoint = points.split(' ').pop()?.split(',') || ['670', '145']

  const donutStyle = useMemo(() => {
    if (!total) return { background: '#1b2430' }
    const p1 = approvalRate
    const p2 = p1 + rejectionRate
    return {
      background: `conic-gradient(#24d6a5 0% ${p1}%, #f0606b ${p1}% ${p2}%, #f3b64b ${p2}% 100%)`,
    }
  }, [total, approvalRate, rejectionRate])

  return (
    <>
      <header className="topbar">
        <div>
          <span className="status-chip"><span className="live-dot" />LIVE</span>
          <span className="topbar-separator" />
          <span className="topbar-time">{loading ? 'Sincronizando PostgreSQL...' : 'Telemetria conectada à API'}</span>
        </div>
        <div className="topbar-actions">
          <div className="time-filter">
            {[
              [1, 'Última hora'],
              [24, '24h'],
              [168, '7 dias'],
              [0, 'Tudo'],
            ].map(([val, label]) => (
              <button key={String(val)} className={hours === val ? 'active' : ''} onClick={() => setHours(Number(val))}>
                {label}
              </button>
            ))}
          </div>
          <button className="icon-button" aria-label="Notificações" onClick={() => onNavigate('alerts')}>
            <Icon name="bell" />
            {alerts?.active_alerts?.length > 0 && <span className="notification-dot" />}
          </button>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="page-heading">
          <div>
            <p className="eyebrow">CENTRAL DE MONITORAMENTO</p>
            <h2>Visão geral de operações</h2>
            <p>Métricas consolidadas em tempo real a partir das transações avaliadas e persistidas no banco.</p>
          </div>
          <button className="export-button" onClick={() => onNavigate('simulator')}>
            <Icon name="pulse" size={16} /> Testar no Simulador
          </button>
        </div>

        {alerts?.active_alerts?.length > 0 && (
          <div className="modal-alert" style={{ marginBottom: 18, cursor: 'pointer' }} onClick={() => onNavigate('alerts')}>
            <Icon name="bell" size={16} />
            <p>
              <strong>{alerts.active_alerts[0].titulo}</strong>
              <span>{alerts.active_alerts[0].descricao}</span>
            </p>
          </div>
        )}

        <div className="kpi-grid">
          <article className="kpi-card">
            <div className="kpi-top"><span>TRANSAÇÕES / VAZÃO</span><span className="metric-icon metric-icon--green"><Icon name="pulse" /></span></div>
            <div className="kpi-value">{total.toLocaleString('pt-BR')} <small>({rps} RPS)</small></div>
            <div className="kpi-bottom"><span className="positive"><Icon name="trend" size={13} /> Persistidas</span><span>no PostgreSQL</span></div>
            <Sparkline />
          </article>

          <article className="kpi-card">
            <div className="kpi-top"><span>LATÊNCIA MÉDIA</span><span className="metric-icon metric-icon--blue"><Icon name="clock" /></span></div>
            <div className="kpi-value">{latency} <small>ms</small></div>
            <div className="kpi-bottom"><span className="sla-ok"><Icon name="check" size={11} /> SLA &lt; 500ms</span><span>inferência + EV</span></div>
            <div className="latency-track"><i style={{ width: `${Math.min(100, Math.max(4, (latency / 500) * 100))}%` }} /></div>
          </article>

          <article className="kpi-card">
            <div className="kpi-top"><span>TAXA DE APROVAÇÃO</span><span className="metric-icon metric-icon--green"><Icon name="check" /></span></div>
            <div className="kpi-value">{approvalRate.toFixed(1).replace('.', ',')}<small>%</small></div>
            <div className="kpi-bottom"><span className="positive"><Icon name="trend" size={13} /> {approved.toLocaleString('pt-BR')}</span><span>aprovadas</span></div>
            <Sparkline color="blue" />
          </article>

          <article className="kpi-card kpi-card--money">
            <div className="kpi-top"><span>PERDA FINANCEIRA EVITADA</span><span className="metric-icon metric-icon--purple">R$</span></div>
            <div className="kpi-value"><small>R$</small> {savedInt}<sup>,{savedDec}</sup></div>
            <div className="kpi-bottom"><span className="positive"><Icon name="trend" size={13} /> Volume</span><span>{formatBRL(volumeBRL)} processados</span></div>
          </article>
        </div>

        <div className="charts-grid">
          <article className="panel traffic-panel">
            <div className="panel-header">
              <div><h3>Telemetria de inferência</h3><p>Série temporal real de avaliações ({series.length} pontos)</p></div>
              <div className="chart-legend"><span><i className="legend-line" />Volume</span><span><i className="legend-dot" />Fila pendente: {k.fila_revisao_pendente || 0}</span></div>
            </div>
            <div className="chart-shell">
              <div className="y-axis">
                <span>{maxTick}</span>
                <span>{Math.round(maxTick * 0.75)}</span>
                <span>{Math.round(maxTick * 0.5)}</span>
                <span>{Math.round(maxTick * 0.25)}</span>
                <span>0</span>
              </div>
              <svg viewBox="0 0 670 150" preserveAspectRatio="none" className="traffic-chart">
                <defs>
                  <linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#24d6a5" stopOpacity=".28" />
                    <stop offset="100%" stopColor="#24d6a5" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <g className="chart-grid"><path d="M0 10H670M0 45H670M0 80H670M0 115H670M0 149H670" /></g>
                <path className="traffic-area" d={`M${points} L670,150 L0,150 Z`} />
                <polyline className="traffic-line" points={points} />
                <circle cx={lastPoint[0]} cy={lastPoint[1]} r="4" className="chart-last-dot" />
              </svg>
              <div className="x-axis">
                <span>{labels[0]}</span>
                <span>{labels[1]}</span>
                <span>{labels[2]}</span>
              </div>
            </div>
            <div className="chart-stats">
              <div><span>TOTAL</span><strong>{total.toLocaleString('pt-BR')} <small>TXN</small></strong></div>
              <div><span>LATÊNCIA</span><strong>{latency} <small>ms</small></strong></div>
              <div><span>FILA MANUAL</span><strong>{Number(k.fila_revisao_pendente || 0).toLocaleString('pt-BR')} <small>casos</small></strong></div>
              <div className="stable"><span>STATUS</span><strong><i />{total > 0 ? 'ATIVO' : 'AGUARDANDO'}</strong></div>
            </div>
          </article>

          <article className="panel decision-panel">
            <div className="panel-header"><div><h3>Distribuição de decisões</h3><p>Motor Expected Value</p></div></div>
            <div className="donut-wrap">
              <div className="donut" style={donutStyle}><div><strong>{total.toLocaleString('pt-BR')}</strong><span>DECISÕES</span></div></div>
            </div>
            <div className="decision-list">
              <div><span className="decision-color approved" /><p><span>Aprovado (APPROVED)</span><strong>{approved.toLocaleString('pt-BR')}</strong></p><b>{approvalRate.toFixed(1)}%</b></div>
              <div><span className="decision-color blocked" /><p><span>Bloqueado (REJECTED)</span><strong>{rejected.toLocaleString('pt-BR')}</strong></p><b>{rejectionRate.toFixed(1)}%</b></div>
              <div><span className="decision-color pending" /><p><span>Fila de revisão (ANALYSIS)</span><strong>{analysis.toLocaleString('pt-BR')}</strong></p><b>{analysisRate.toFixed(1)}%</b></div>
            </div>
            <a href="#review" className="panel-link" onClick={(e) => { e.preventDefault(); onNavigate('review') }}>
              Abrir Fila de Revisão ({k.fila_revisao_pendente || 0}) <Icon name="arrow" size={15} />
            </a>
          </article>
        </div>
      </div>
    </>
  )
}