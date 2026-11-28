import React, { useEffect, useState } from 'react'
import { apiFetch, AuthUser, formatBRL } from '../lib/api'
import { Icon, ProductHeader } from '../components/ui'

const buildPaysimPreset = () => ({
  external_tx_id: `sim_paysim_${Date.now()}`,
  entidade_origem: 'C192837465',
  entidade_destino: 'M987654321',
  step: 14,
  type: 'TRANSFER',
  amount: 4850.0,
  oldbalanceOrg: 4850.0,
  newbalanceOrig: 0.0,
  oldbalanceDest: 0.0,
  newbalanceDest: 0.0,
})

const buildIeeePreset = () => ({
  external_tx_id: `sim_ieee_${Date.now()}`,
  entidade_origem: 'usr_98412',
  amount: 1290.0,
  TransactionAmt: 1290.0,
  C1: 4.0,
  C14: 2.0,
  V258: 3.5,
  V156: 1.2,
  V294: 2.0,
})

export function SimulatorScreen({ user }: { user: AuthUser }) {
  const [apiKey, setApiKey] = useState('')
  const [gateways, setGateways] = useState<any[]>([])
  const [payloadText, setPayloadText] = useState(() => JSON.stringify(buildPaysimPreset(), null, 2))
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    apiFetch<any[]>('/v1/governance/gateways')
      .then((list) => setGateways((list || []).filter((g) => g.ativo)))
      .catch(() => {})
  }, [])

  const applyPreset = (kind: 'PAYSIM' | 'IEEE_CIS') => {
    setError('')
    setResult(null)
    setPayloadText(JSON.stringify(kind === 'PAYSIM' ? buildPaysimPreset() : buildIeeePreset(), null, 2))
  }

  const handleEval = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const parsed = JSON.parse(payloadText)
      parsed.external_tx_id = `sim_${Date.now()}`
      const res = await apiFetch('/v1/transactions/eval', {
        method: 'POST',
        headers: { 'X-API-Key': apiKey.trim() },
        body: JSON.stringify(parsed),
      })
      setResult(res)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <ProductHeader current="Simulador Real-Time" parent="Operações" user={user} />
      <main className="feature-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">INFERENCE ENGINE · XGBOOST + EXPECTED VALUE</p>
            <h2>Simulador de avaliação transacional</h2>
            <p>Dispare payloads reais contra POST /v1/transactions/eval utilizando a X-API-Key de um Gateway ativo.</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="filter-button" onClick={() => applyPreset('PAYSIM')}>Preset PaySim</button>
            <button type="button" className="filter-button" onClick={() => applyPreset('IEEE_CIS')}>Preset IEEE-CIS</button>
          </div>
        </div>

        <div className="xai-layout">
          <form className="transaction-panel" onSubmit={handleEval} style={{ padding: 20 }}>
            <label className="modal-field">
              <span>X-API-Key do Gateway <b>*</b></span>
              <div className="modal-input">
                <input required value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="flw_live_..." />
              </div>
              <small>
                {gateways.length > 0
                  ? `Gateways ativos no banco: ${gateways.map((g) => `${g.nome} (${g.key_prefix}…)`).join(', ')}`
                  : 'Nenhum gateway ativo encontrado — cadastre um em Gateways & Keys para emitir uma X-API-Key.'}
              </small>
            </label>

            <label className="modal-field" style={{ marginTop: 14 }}>
              <span>Payload JSON da Transação <b>*</b></span>
              <textarea
                rows={13}
                value={payloadText}
                onChange={(e) => setPayloadText(e.target.value)}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
              />
            </label>

            {error && <p className="danger-text" style={{ fontSize: 12, marginTop: 8 }}>{error}</p>}

            <button type="submit" className="primary-cta" disabled={loading} style={{ marginTop: 14 }}>
              {loading ? 'Avaliando...' : 'Avaliar Transação em Tempo Real'} <Icon name="arrow" size={16} />
            </button>
          </form>

          <div className="explain-panel" style={{ padding: 20 }}>
            <div className="section-title" style={{ padding: '0 0 14px 0' }}>
              <div><p className="eyebrow">RESULTADO DA INFERÊNCIA</p><h3>Decisão & Expected Loss</h3></div>
              {result && <span className="status-chip"><span className="live-dot" />{result.latency_ms} ms</span>}
            </div>

            {!result ? (
              <div className="empty-state">
                <Icon name="pulse" size={24} />
                <strong>Aguardando disparo</strong>
                <span>Informe sua X-API-Key e clique em "Avaliar Transação em Tempo Real".</span>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
                <div className="prediction-summary">
                  <div>
                    <span>DECISÃO</span>
                    <strong className={result.decisao === 'APPROVED' ? 'safe-text' : result.decisao === 'REJECTED' ? 'danger-text' : ''}>
                      {result.decisao}
                    </strong>
                  </div>
                  <Icon name="arrow" size={16} />
                  <div><span>FRAUD SCORE</span><strong>{(Number(result.fraud_score || 0) * 100).toFixed(2)}%</strong></div>
                  <Icon name="arrow" size={16} />
                  <div><span>ORIGEM</span><strong>{result.origem_decisao}</strong></div>
                </div>

                {result.expected_loss && (
                  <div className="signal-list">
                    <div><span>EL Approve</span><strong>{formatBRL(result.expected_loss.approve)}</strong></div>
                    <div><span>EL Reject</span><strong>{formatBRL(result.expected_loss.reject)}</strong></div>
                    <div><span>EL Analysis</span><strong>{formatBRL(result.expected_loss.analysis)}</strong></div>
                  </div>
                )}

                <pre style={{ fontSize: 11, color: '#9fb0bf', background: '#0b1017', padding: 12, borderRadius: 8, overflowX: 'auto' }}>
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  )
}