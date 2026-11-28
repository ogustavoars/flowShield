import React, { useEffect, useState } from 'react'
import { apiFetch, AuthUser, formatBRL, formatDateTime } from '../lib/api'
import { Icon, ProductHeader } from '../components/ui'

export function CaseInvestigationScreen({
  user,
  review,
  onSelectReview,
  onBack,
  onResolved,
}: {
  user: AuthUser
  review: any
  onSelectReview: (rev: any) => void
  onBack: () => void
  onResolved: (updated: any) => void
}) {
  const [justificativa, setJustificativa] = useState('')
  const [adicionarLista, setAdicionarLista] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (review) {
      setJustificativa(review.justificativa || '')
      return
    }
    apiFetch<{ items: any[] }>('/v1/reviews?status=ALL&limit=1')
      .then((res) => {
        if (res.items?.[0]) return apiFetch(`/v1/reviews/${res.items[0].review_id}`)
        return null
      })
      .then((detail) => {
        if (detail) onSelectReview(detail)
      })
      .catch(() => {})
  }, [review?.review_id])

  if (!review) {
    return (
      <>
        <ProductHeader current="Explicabilidade da Transação" parent="Operações" user={user} />
        <main className="feature-main">
          <div className="empty-state">
            <Icon name="eye" size={24} />
            <strong>Nenhum caso carregado para perícia TreeSHAP</strong>
            <span>Selecione uma transação na Fila de Revisão Manual para inspecionar os pesos SHAP.</span>
            <button className="add-entry" style={{ marginTop: 12 }} onClick={onBack}>Ir para Fila de Revisão</button>
          </div>
        </main>
      </>
    )
  }

  const tx = review.transacao || {}
  const shap = tx.shap_valores || { top_features: [], base_value: 0, computation_ms: 0 }
  const features: any[] = shap.top_features || []
  const maxAbs = Math.max(...features.map((f) => Math.abs(Number(f.shap_value || 0))), 0.001)
  const shapDelta = features.reduce((acc, f) => acc + Number(f.shap_value || 0), 0)
  const scorePct = Math.round(Number(tx.fraud_score || 0) * 100)
  const isDone = review.status === 'CONCLUIDA'
  const statusClass =
    review.decisao_final === 'APPROVED' ? 'held-status--approved' : review.decisao_final === 'REJECTED' ? 'held-status--blocked' : ''

  const submitDecision = async (decisao_final: 'APPROVED' | 'REJECTED') => {
    if (justificativa.trim().length < 5) {
      setError('Informe uma justificativa técnica com pelo menos 5 caracteres.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const updated = await apiFetch(`/v1/reviews/${review.review_id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          decisao_final,
          fraude_confirmada: decisao_final === 'REJECTED',
          justificativa: justificativa.trim(),
          adicionar_lista: adicionarLista || null,
        }),
      })
      onResolved(updated)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <ProductHeader current="Explicabilidade da Transação" parent="Operações" user={user} />
      <main className="feature-main">
        <div className="transaction-context">
          <div>
            <p className="eyebrow">ANÁLISE DE TRANSAÇÃO</p>
            <h2>#{tx.external_tx_id}</h2>
          </div>
          <i />
          <div><span>VALOR</span><strong>{formatBRL(tx.valor)}</strong></div>
          <i />
          <div><span>ORIGEM</span><strong>{tx.entidade_origem_mascarada || 'N/A'}</strong></div>
          <div className={`held-status ${statusClass}`}>
            <span />
            {review.decisao_final === 'APPROVED'
              ? 'TRANSAÇÃO APROVADA'
              : review.decisao_final === 'REJECTED'
              ? 'HARD BLOCK CONFIRMADO'
              : 'RETIDO EM REVISÃO'}
          </div>
        </div>

        <div className="xai-layout">
          <div className="transaction-panel">
            <div className="section-title">
              <div><p className="eyebrow">CONTEXTO</p><h3>Dados da transação</h3></div>
              <span className="risk-score-ring"><strong>{scorePct}</strong><small>/100</small></span>
            </div>

            <div className="detail-group">
              <p className="detail-label">IDENTIFICAÇÃO</p>
              <div className="detail-grid">
                <div><span>ID da transação</span><strong>{tx.external_tx_id}</strong></div>
                <div><span>Data e hora</span><strong>{formatDateTime(tx.criado_em)}</strong></div>
                <div><span>Domínio</span><strong>{tx.dominio}</strong></div>
                <div><span>Modelo ativo</span><strong>{tx.modelo_versao}</strong></div>
              </div>
            </div>

            <div className="detail-group">
              <p className="detail-label">EXPECTED LOSS MATRIX (R$)</p>
              <div className="signal-list">
                <div><span>EL Approve</span><strong className="safe-text">{formatBRL(tx.expected_loss?.approve)}</strong><b>Risco FN</b></div>
                <div><span>EL Reject</span><strong className="danger-text">{formatBRL(tx.expected_loss?.reject)}</strong><b>Custo FP</b></div>
                <div><span>EL Analysis</span><strong>{formatBRL(tx.expected_loss?.analysis)}</strong><b>Revisão</b></div>
              </div>
            </div>

            <div className="detail-group">
              <p className="detail-label">PAYLOAD AUDITADO</p>
              <pre style={{ fontSize: 11, color: '#9fb0bf', background: '#0b1017', padding: 10, borderRadius: 8, overflowX: 'auto' }}>
                {JSON.stringify(tx.payload_resumo || {}, null, 2)}
              </pre>
            </div>
          </div>

          <div className="explain-panel">
            <div className="section-title shap-heading">
              <div>
                <p className="eyebrow">EXPLAINABLE AI · TREESHAP</p>
                <h3>Por que esta transação foi retida?</h3>
                <span>Contribuição marginal de cada feature para o score ({shap.computation_ms || 0} ms).</span>
              </div>
              <div className="model-pill"><span className="live-dot" />{tx.modelo_versao || 'XGBoost'}</div>
            </div>

            <div className="prediction-summary">
              <div><span>SCORE BASE</span><strong>{Number(shap.base_value || 0).toFixed(2)}</strong></div>
              <Icon name="arrow" size={16} />
              <div><span>CONTRIBUIÇÃO SHAP</span><strong className="danger-text">{shapDelta >= 0 ? '+' : ''}{shapDelta.toFixed(2)}</strong></div>
              <Icon name="arrow" size={16} />
              <div className="final-score"><span>SCORE FINAL</span><strong>{Number(tx.fraud_score || 0).toFixed(2)}</strong></div>
            </div>

            <div className="shap-chart">
              <div className="shap-axis"><span>REDUZ RISCO</span><i /><span>AUMENTA RISCO</span></div>
              {features.map((item) => {
                const val = Number(item.shap_value || 0)
                const isRisk = val >= 0
                return (
                  <div className="shap-row" key={item.feature}>
                    <span title={`${item.feature} = ${item.value}`}>{item.feature} ({String(item.value ?? 'null')})</span>
                    <div className="shap-bar-zone">
                      <i className="shap-midline" />
                      <b className={`shap-bar shap-bar--${isRisk ? 'risk' : 'safe'}`} style={{ width: `${Math.min(115, (Math.abs(val) / maxAbs) * 112)}px` }} />
                    </div>
                    <strong className={isRisk ? 'danger-text' : 'safe-text'}>{isRisk ? '+' : ''}{val.toFixed(3)}</strong>
                  </div>
                )
              })}
              <div className="shap-legend"><span><i className="risk" />Aumenta o risco</span><span><i className="safe" />Reduz o risco</span><small>Valores TreeSHAP</small></div>
            </div>

            <div className="analyst-decision">
              <label>
                <span>Justificativa da Decisão Humana do Analista <b>OBRIGATÓRIO</b></span>
                <textarea
                  disabled={isDone}
                  value={justificativa}
                  onChange={(e) => setJustificativa(e.target.value)}
                  placeholder="Descreva os indícios SHAP e a evidência operacional para auditoria..."
                />
              </label>
              {!isDone && (
                <div style={{ marginTop: 10 }}>
                  <select
                    value={adicionarLista}
                    onChange={(e) => setAdicionarLista(e.target.value)}
                    style={{ background: '#0e141c', border: '1px solid #222b36', color: '#dbe1e3', padding: '8px 10px', borderRadius: 8, fontSize: 12 }}
                  >
                    <option value="">Ação preventiva: não alterar listas de restrição</option>
                    <option value="BLACKLIST">Adicionar entidade à BLACKLIST</option>
                    <option value="WHITELIST">Adicionar entidade à WHITELIST</option>
                  </select>
                </div>
              )}
              {error && <p className="danger-text" style={{ fontSize: 12, marginTop: 8 }}>{error}</p>}
              <div className="decision-note"><Icon name="lock" size={14} />A justificativa e a decisão serão registradas na trilha imutável de auditoria LGPD.</div>
            </div>

            <div className="decision-bar">
              <div><span>DECISÃO HUMANA</span><p>{isDone ? `Concluída como ${review.decisao_final}` : 'Revise as evidências antes de concluir.'}</p></div>
              {!isDone ? (
                <>
                  <button className="hard-block" disabled={submitting} onClick={() => submitDecision('REJECTED')}>
                    <Icon name="x" size={16} />Confirmar Hard Block
                  </button>
                  <button className="approve-transaction" disabled={submitting} onClick={() => submitDecision('APPROVED')}>
                    <Icon name="check" size={16} />Aprovar Transação
                  </button>
                </>
              ) : (
                <button className="filter-button" onClick={onBack}>Voltar para Fila</button>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  )
}