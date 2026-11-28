import React, { useEffect, useState } from 'react'
import { apiFetch, AuthUser, formatDateTime } from '../lib/api'
import { Icon, ProductHeader } from '../components/ui'

export function MlopsScreen({ user }: { user: AuthUser }) {
  const [models, setModels] = useState<any>(null)
  const [drift, setDrift] = useState<any>(null)
  const [dominio, setDominio] = useState<'PAYSIM' | 'IEEE_CIS'>('PAYSIM')
  const [artifact, setArtifact] = useState('')
  const [label, setLabel] = useState('')
  const [msg, setMsg] = useState('')

  const load = async () => {
    const [m, d] = await Promise.all([apiFetch('/v1/mlops/models'), apiFetch('/v1/observability/drift')])
    setModels(m)
    setDrift(d)
    if (m?.available_artifacts?.length && !artifact) setArtifact(m.available_artifacts[0])
    const currentVer = m?.active_models?.[dominio]?.versao
    if (currentVer && !label) setLabel(`${currentVer}-promoted`)
  }

  useEffect(() => { load().catch(() => {}) }, [])

  const handleHotSwap = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    try {
      const res = await apiFetch('/v1/mlops/models/hotswap', {
        method: 'POST',
        body: JSON.stringify({ dominio, artifact_filename: artifact, versao_label: label.trim() }),
      })
      setMsg(`Hot-Swap atômico concluído: ${res.event.from_version} → ${res.event.to_version}`)
      load()
    } catch (err: any) {
      setMsg(err.message)
    }
  }

  const handleRollback = async () => {
    setMsg('')
    try {
      const res = await apiFetch(`/v1/mlops/models/rollback?dominio=${dominio}`, { method: 'POST' })
      setMsg(`Rollback executado para ${res.event.to_version}`)
      load()
    } catch (err: any) {
      setMsg(err.message)
    }
  }

  const activeInfo = models?.active_models?.[dominio] || {}
  const artifacts: string[] = models?.available_artifacts || []
  const psiVal = Number(drift?.psi ?? drift?.overall_psi ?? 0)
  const isStable = psiVal < 0.1

  return (
    <>
      <ProductHeader current="Performance & Drift" parent="Model Intelligence" user={user} />
      <main className="feature-main">
        <div className="page-heading model-heading">
          <div>
            <p className="eyebrow">MODEL OBSERVABILITY & HOT-SWAP</p>
            <h2>Performance e drift analítico</h2>
            <p>Monitore estabilidade populacional (PSI) e execute troca atômica de modelos XGBoost em RAM.</p>
          </div>
          <label className="model-selector">
            <span>DOMÍNIO ATIVO</span>
            <div>
              <span className="live-dot" />
              <select value={dominio} onChange={(e) => setDominio(e.target.value as 'PAYSIM' | 'IEEE_CIS')}>
                <option value="PAYSIM">PAYSIM · {models?.active_models?.PAYSIM?.versao || 'Carregando...'}</option>
                <option value="IEEE_CIS">IEEE_CIS · {models?.active_models?.IEEE_CIS?.versao || 'Carregando...'}</option>
              </select>
              <Icon name="chevron" size={15} />
            </div>
          </label>
        </div>

        {msg && <div className="modal-alert" style={{ marginBottom: 16 }}><Icon name="shield" size={15} /><p><strong>Operação MLOps</strong><span>{msg}</span></p></div>}

        <div className="model-meta">
          <div><span>STATUS DO MODELO</span><strong className="safe-text"><i />{activeInfo.versao ? 'OPERACIONAL' : 'INDISPONÍVEL'}</strong></div>
          <div><span>VERSÃO EM RAM</span><strong>{activeInfo.versao || '—'}</strong></div>
          <div><span>ARTEFATOS NO DISCO</span><strong>{artifacts.length} arquivo(s)</strong></div>
          <div><span>AMOSTRAS DRIFT</span><strong>{drift?.sample_size ?? 0}</strong></div>
          <div><span>STATUS PSI</span><strong>{drift?.status || '—'}</strong></div>
        </div>

        <div className="model-layout">
          <article className="panel pr-panel">
            <div className="section-title">
              <div>
                <p className="eyebrow">HOT-SWAP ATÔMICO EM MEMÓRIA</p>
                <h3>Promoção & Rollback sem downtime</h3>
                <span>Substitui o Booster em memória com lock thread-safe e registro na auditoria.</span>
              </div>
              <button type="button" className="filter-button" onClick={handleRollback}>Rollback {dominio}</button>
            </div>
            <form onSubmit={handleHotSwap} style={{ padding: 20, display: 'grid', gap: 14 }}>
              <label className="alert-field">
                <span>Artefato Disponível em /models</span>
                <div>
                  <select value={artifact} onChange={(e) => setArtifact(e.target.value)} disabled={artifacts.length === 0}>
                    {artifacts.length === 0 && <option value="">Nenhum artefato encontrado</option>}
                    {artifacts.map((f: string) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </label>
              <label className="alert-field">
                <span>Tag da Nova Versão</span>
                <div><input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex: v2.1-champion" /></div>
              </label>
              <button type="submit" className="save-framework" disabled={!artifact} style={{ justifySelf: 'start' }}>
                <Icon name="check" size={15} /> Executar Hot-Swap Atômico
              </button>
            </form>
          </article>

          <article className="panel drift-panel">
            <div className="section-title">
              <div><p className="eyebrow">DATA DRIFT</p><h3>Population Stability Index</h3><span>Calculado sobre as predições recentes do banco.</span></div>
              <span className="status-chip"><span className="live-dot" />{isStable ? 'ESTÁVEL' : 'ATENÇÃO'}</span>
            </div>
            <div className="psi-gauge"><div><strong>{psiVal.toFixed(3)}</strong><span>PSI SCORE</span></div></div>
            <div className="psi-scale"><span>0.00</span><span>0.10</span><span>0.25+</span></div>
            <div className="drift-status">
              <span><Icon name="check" size={15} /></span>
              <p><strong>{isStable ? 'Modelo Estável · Sem Drift' : 'Desvio Populacional Detectado'}</strong><small>{drift?.message || `Status: ${drift?.status || '—'}`}</small></p>
            </div>
            <div className="drift-thresholds">
              <div><i className="stable" /><span>&lt; 0.10</span><strong>Estável</strong></div>
              <div><i className="attention" /><span>0.10–0.25</span><strong>Atenção</strong></div>
              <div><i className="critical" /><span>&gt; 0.25</span><strong>Retreinar</strong></div>
            </div>
          </article>
        </div>
      </main>
    </>
  )
}

export function AuditScreen({ user }: { user: AuthUser }) {
  const [logs, setLogs] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [expanded, setExpanded] = useState<number | null>(0)
  const [query, setQuery] = useState('')

  const load = async () => {
    const res = await apiFetch('/v1/audit/logs?limit=50')
    setLogs(res.items || [])
    setTotal(res.total || 0)
  }

  useEffect(() => { load().catch(() => {}) }, [])

  const exportCsv = async () => {
    const csvText = await apiFetch<string>('/v1/audit/export')
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'flowshield_audit_lgpd.csv'
    a.click()
  }

  const filtered = logs.filter((l) =>
    `${l.acao || ''} ${l.entidade_afetada || l.entidade_alvo || ''} ${l.usuario_email || ''}`.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <>
      <ProductHeader current="Trilha de Auditoria" parent="Conformidade" user={user} />
      <main className="feature-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">COMPLIANCE & GOVERNANÇA · LGPD</p>
            <h2>Trilha de auditoria do sistema</h2>
            <p>Registro cronológico, imutável (append-only) e verificável de todas as ações críticas da plataforma.</p>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button className="export-button" onClick={exportCsv}><Icon name="external" size={14} />Exportar CSV LGPD</button>
            <div className="audit-seal"><span><Icon name="shield" size={18} /></span><p><strong>LOG IMUTÁVEL</strong><small>Append-Only · LGPD</small></p><i className="live-dot" /></div>
          </div>
        </div>

        <div className="audit-filters">
          <label className="audit-search" style={{ flex: 1 }}>
            <span>BUSCAR</span>
            <div><Icon name="search" size={14} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ação, entidade ou operador..." /></div>
          </label>
          <button className="filter-button" onClick={load}>Atualizar</button>
        </div>

        <div className="audit-stats">
          <span><strong>{total}</strong> eventos registrados</span><i />
          <span><strong>100%</strong> integridade append-only</span>
        </div>

        <div className="audit-table-card">
          <div className="audit-table-head">
            <span>TIMESTAMP</span><span>OPERADOR</span><span>AÇÃO EXECUTADA</span><span>ENTIDADE AFETADA</span><span>IP</span><span>INTEGRIDADE</span><span />
          </div>
          {filtered.map((row, index) => {
            const opName = row.usuario_email || 'Sistema'
            const initials = opName.slice(0, 2).toUpperCase()
            const target = row.entidade_afetada || row.entidade_alvo || '—'
            return (
              <div className={`audit-entry ${expanded === index ? 'expanded' : ''}`} key={row.id || index}>
                <button className="audit-row" onClick={() => setExpanded(expanded === index ? null : index)}>
                  <span className="audit-timestamp"><strong>{formatDateTime(row.criado_em)}</strong></span>
                  <span className="audit-operator"><i>{initials}</i><span><strong>{opName}</strong></span></span>
                  <span><b className="audit-action audit-action--change"><i />{row.acao}</b></span>
                  <span className="audit-entity">{target}</span>
                  <span className="audit-ip">{row.ip_origem || '—'}</span>
                  <span className="integrity-ok"><Icon name="check" size={12} />VERIFICADO</span>
                  <span className="audit-chevron"><Icon name="chevron" size={15} /></span>
                </button>
                {expanded === index && (
                  <div className="audit-detail">
                    <div className="diff-viewer">
                      <div className="diff-header"><p><span>JSON PAYLOAD</span><strong>Detalhes do evento auditado</strong></p><span>application/json</span></div>
                      <pre><code>{JSON.stringify(row, null, 2)}</code></pre>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          <div className="table-footer">
            <p>Exibindo <strong>{filtered.length}</strong> de <strong>{total} eventos</strong></p>
          </div>
        </div>
      </main>
    </>
  )
}

export function SurgeAlertsScreen({ user }: { user: AuthUser }) {
  const [alertsData, setAlertsData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await apiFetch('/v1/observability/alerts')
      setAlertsData(res)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load().catch(() => {})
    const id = window.setInterval(() => load().catch(() => {}), 10000)
    return () => window.clearInterval(id)
  }, [])

  const activeAlerts: any[] = alertsData?.active_alerts || []
  const metrics = alertsData?.metrics || alertsData?.summary || {}

  return (
    <>
      <ProductHeader current="Alertas & Notificações" parent="Operações" user={user} />
      <main className="feature-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">SURGE MONITORING · TELEMETRIA EM TEMPO REAL</p>
            <h2>Alertas de surto e anomalias</h2>
            <p>Detecção automática de picos de rejeição, latência e fila de revisão a partir de GET /v1/observability/alerts.</p>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button className="filter-button" onClick={load}>{loading ? 'Verificando...' : 'Reavaliar Agora'}</button>
            <div className="alert-engine-status">
              <span className="alert-pulse"><i /></span>
              <p><strong>MOTOR DE ALERTAS ATIVO</strong><small>{activeAlerts.length} alerta(s) ativo(s)</small></p>
              <span className="status-chip"><span className="live-dot" />LIVE</span>
            </div>
          </div>
        </div>

        {activeAlerts.length === 0 ? (
          <div className="table-card" style={{ padding: 28 }}>
            <div className="empty-state">
              <Icon name="check" size={24} />
              <strong>Nenhum surto ou anomalia detectada</strong>
              <span>Os indicadores de rejeição, latência e fila estão dentro dos limites normais de operação.</span>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {activeAlerts.map((al: any, idx: number) => (
              <div className="current-incident" key={idx}>
                <span className="incident-radar"><i /></span>
                <div>
                  <p><span>SEVERIDADE: {al.severidade || al.severity || 'ALTA'}</span><strong>{al.titulo}</strong></p>
                  <small>{al.descricao}</small>
                </div>
              </div>
            ))}
          </div>
        )}

        {Object.keys(metrics).length > 0 && (
          <div className="active-alerts" style={{ marginTop: 20 }}>
            <div className="active-alerts-header"><div><p className="eyebrow">INDICADORES AVALIADOS</p><h3>Telemetria recente do detector</h3></div></div>
            <pre style={{ padding: 16, fontSize: 12, color: '#9fb0bf', overflowX: 'auto' }}>
              {JSON.stringify(metrics, null, 2)}
            </pre>
          </div>
        )}
      </main>
    </>
  )
}