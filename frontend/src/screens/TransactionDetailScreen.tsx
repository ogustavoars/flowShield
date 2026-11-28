import React, { useEffect, useState } from 'react'
import { apiFetch, formatBRL, formatDateTime } from '../lib/api'
import { Icon } from '../components/ui'

export function TransactionDetailScreen({
  reviewId,
  onSelectReviewId,
  onBackToQueue,
}: {
  reviewId: string | null
  onSelectReviewId: (id: string) => void
  onBackToQueue: () => void
}) {
  const [item, setItem] = useState<any>(null)
  const [justificativa, setJustificativa] = useState('')
  const [addList, setAddList] = useState<'' | 'BLACKLIST' | 'WHITELIST'>('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      setError(null)
      try {
        let targetId = reviewId
        if (!targetId) {
          const list = await apiFetch<{ items: any[] }>('/v1/reviews?status=ALL&limit=1')
          if (list.items?.length) {
            targetId = list.items[0].review_id
            onSelectReviewId(targetId!)
          }
        }
        if (!targetId) {
          if (active) setItem(null)
          return
        }
        const detail = await apiFetch(`/v1/reviews/${targetId}`)
        if (active) {
          setItem(detail)
          setJustificativa(detail.justificativa || '')
        }
      } catch (e: any) {
        if (active) setError(e.message)
      }
    }
    load()
    return () => { active = false }
  }, [reviewId])

  // Substitua handleResolve (linhas ~46-68):
  const MIN_JUSTIFICATIVA = 15

  const handleResolve = async (decisao_final: 'APPROVED' | 'REJECTED') => {
    if (!item) return
    if (justificativa.trim().length < MIN_JUSTIFICATIVA) {
      setError(`Informe uma justificativa técnica com pelo menos ${MIN_JUSTIFICATIVA} caracteres (RF040).`)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const updated = await apiFetch(`/v1/reviews/${item.review_id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          decisao_final,
          fraude_confirmada: decisao_final === 'REJECTED',
          justificativa: justificativa.trim(),
          adicionar_lista: addList || null,
        }),
      })
      setItem(updated)
      setFeedback(`Parecer registrado como ${decisao_final} na trilha imutável de auditoria.`)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (!item) {
    return (
      <main className="feature-main">
        <div className="page-heading">
          <div><p className="eyebrow">EXPLAINABLE AI · TREESHAP</p><h2>Explicabilidade da Transação</h2><p>Nenhum caso selecionado no momento.</p></div>
          <button className="add-entry" onClick={onBackToQueue}>Voltar para Fila de Revisão</button>
        </div>
        {error && <p className="danger-text">{error}</p>}
      </main>
    )
  }

  const tx = item.transacao
  const scorePct = Math.round((tx.fraud_score || 0) * 100)
  const shapFeatures: Array<{ feature: string; shap_value: number; feature_value?: any }> =
    tx.shap_valores?.top_features || []
  const maxAbs = Math.max(0.01, ...shapFeatures.map((f) => Math.abs(Number(f.shap_value || 0))))
  const statusClass = item.decisao_final === 'APPROVED' ? 'held-status--approved' : item.decisao_final === 'REJECTED' ? 'held-status--blocked' : ''

  return (
    <main className="feature-main">
      <div className="transaction-context">
        <div><p className="eyebrow">PERÍCIA DE TRANSAÇÃO ({tx.dominio})</p><h2>{tx.external_tx_id}</h2></div>
        <i />
        <div><span>VALOR</span><strong>{formatBRL(tx.valor)}</strong></div>
        <i />
        <div><span>ORIGEM (LGPD)</span><strong>{tx.entidade_origem_mascarada || '—'}</strong></div>
        <div className={`held-status ${statusClass}`}>
          <span />{item.status === 'CONCLUIDA' ? `CONCLUÍDA · ${item.decisao_final}` : item.status}
        </div>
      </div>

      {feedback && (
        <div style={{ background: 'rgba(37,214,165,.12)', border: '1px solid rgba(37,214,165,.35)', color: '#25d6a5', padding: '10px 14px', borderRadius: 10, fontSize: 13, marginBottom: 16 }}>
          {feedback}
        </div>
      )}
      {error && (
        <div style={{ background: 'rgba(255,94,108,.12)', border: '1px solid rgba(255,94,108,.35)', color: '#ff5e6c', padding: '10px 14px', borderRadius: 10, fontSize: 13, marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div className="xai-layout">
        <div className="transaction-panel">
          <div className="section-title">
            <div><p className="eyebrow">CONTEXTO & MATRIZ EV</p><h3>Dados da transação</h3></div>
            <span className="risk-score-ring"><strong>{scorePct}</strong><small>/100</small></span>
          </div>
          <div className="detail-group">
            <p className="detail-label">IDENTIFICAÇÃO</p>
            <div className="detail-grid">
              <div><span>Transaction UUID</span><strong>{tx.id.slice(0, 18)}...</strong></div>
              <div><span>Data e hora</span><strong>{formatDateTime(tx.criado_em)}</strong></div>
              <div><span>Domínio</span><strong>{tx.dominio}</strong></div>
              <div><span>Latência Inferência</span><strong>{tx.latencia_ms} ms</strong></div>
            </div>
          </div>
          <div className="detail-group">
            <p className="detail-label">PERDA FINANCEIRA ESPERADA (EXPECTED LOSS)</p>
            <div className="signal-list">
              <div><span>EL Aprovar (Risco Fraude)</span><strong className="danger-text">{formatBRL(tx.expected_loss?.approve || 0)}</strong><b>{(tx.fraud_score * 100).toFixed(2)}%</b></div>
              <div><span>EL Rejeitar (Fricção FP)</span><strong>{formatBRL(tx.expected_loss?.reject || 0)}</strong><b>Custo fixo</b></div>
              <div><span>EL Revisão Manual</span><strong className="safe-text">{formatBRL(tx.expected_loss?.analysis || 0)}</strong><b>Menor perda</b></div>
            </div>
          </div>
          <div className="detail-group">
            <p className="detail-label">PAYLOAD RESUMIDO</p>
            <pre style={{ background: '#0b0f15', padding: 12, borderRadius: 10, fontSize: 11, color: '#8d98a5', overflowX: 'auto', maxHeight: 180 }}>
              {JSON.stringify(tx.payload_resumo, null, 2)}
            </pre>
          </div>
        </div>

        <div className="explain-panel">
          <div className="section-title shap-heading">
            <div>
              <p className="eyebrow">EXPLAINABLE AI · TREESHAP</p>
              <h3>Contribuição local das variáveis</h3>
              <span>Calculado em {tx.shap_valores?.computation_ms ?? '—'} ms sobre o modelo ativo.</span>
            </div>
            <div className="model-pill"><span className="live-dot" />{tx.modelo_versao}</div>
          </div>

          <div className="prediction-summary">
            <div><span>ORIGEM DECISÃO</span><strong>{tx.origem_decisao}</strong></div>
            <Icon name="arrow" size={16} />
            <div><span>TREESHAP SLA</span><strong className="safe-text">{tx.shap_valores?.computation_ms ?? 0} ms</strong></div>
            <Icon name="arrow" size={16} />
            <div className="final-score"><span>FRAUD SCORE</span><strong>{(tx.fraud_score || 0).toFixed(4)}</strong></div>
          </div>

          <div className="shap-chart">
            <div className="shap-axis"><span>REDUZ RISCO</span><i /><span>AUMENTA RISCO</span></div>
            {shapFeatures.length === 0 && <p style={{ color: '#8d98a5', fontSize: 13 }}>Vetor SHAP indisponível para este registro.</p>}
            {shapFeatures.map((f) => {
              const val = Number(f.shap_value || 0)
              const isRisk = val >= 0
              const widthPx = Math.max(6, Math.round((Math.abs(val) / maxAbs) * 112))
              return (
                <div className="shap-row" key={f.feature}>
                  <span title={String(f.feature_value ?? '')}>{f.feature}</span>
                  <div className="shap-bar-zone">
                    <i className="shap-midline" />
                    <b className={`shap-bar shap-bar--${isRisk ? 'risk' : 'safe'}`} style={{ width: `${widthPx}px` }} />
                  </div>
                  <strong className={isRisk ? 'danger-text' : 'safe-text'}>{val > 0 ? '+' : ''}{val.toFixed(4)}</strong>
                </div>
              )
            })}
            <div className="shap-legend"><span><i className="risk" />Aumenta o risco</span><span><i className="safe" />Reduz o risco</span><small>Top-10 TreeSHAP</small></div>
          </div>

          <div className="analyst-decision">
            <label>
              <span>
                Justificativa da Decisão Humana do Analista{' '}
                <b>OBRIGATÓRIO · MÍN. {MIN_JUSTIFICATIVA} CARACTERES ({justificativa.trim().length}/{MIN_JUSTIFICATIVA})</b>
              </span>
              <textarea
                value={justificativa}
                onChange={(e) => setJustificativa(e.target.value)}
                disabled={item.status === 'CONCLUIDA'}
                placeholder="Descreva as evidências analisadas nos vetores SHAP e no histórico da entidade (mínimo 15 caracteres)..."
              />
            </label>
            {item.status !== 'CONCLUIDA' && (
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 10 }}>
                <span style={{ fontSize: 12, color: '#8d98a5' }}>Ação automática em lista de restrição:</span>
                <select
                  value={addList}
                  onChange={(e) => setAddList(e.target.value as any)}
                  style={{ background: '#0b0f15', border: '1px solid #222b36', color: '#f1f5f5', borderRadius: 8, padding: '6px 10px', fontSize: 12 }}
                >
                  <option value="">Não alterar listas</option>
                  <option value="BLACKLIST">Adicionar hash à BLACKLIST</option>
                  <option value="WHITELIST">Adicionar hash à WHITELIST</option>
                </select>
              </div>
            )}
            <div className="decision-note"><Icon name="lock" size={14} />A justificativa e o parecer alimentam a auditoria LGPD e a métrica de precisão humana.</div>
          </div>

          <div className="decision-bar">
            <div><span>DECISÃO HUMANA</span><p>{item.status === 'CONCLUIDA' ? 'Revisão finalizada.' : 'Revise as evidências antes de concluir.'}</p></div>
            <button className="hard-block" disabled={submitting || item.status === 'CONCLUIDA'} onClick={() => handleResolve('REJECTED')}>
              <Icon name="x" size={16} />Confirmar Hard Block
            </button>
            <button className="approve-transaction" disabled={submitting || item.status === 'CONCLUIDA'} onClick={() => handleResolve('APPROVED')}>
              <Icon name="check" size={16} />Aprovar Transação
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}