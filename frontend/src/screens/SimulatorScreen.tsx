import React, { useState } from 'react'
import { apiFetch, formatBRL } from '../lib/api'
import { Icon } from '../components/ui'

const PAYSIM_PRESET = {
  external_tx_id: `sim_paysim_${Date.now()}`,
  entidade_origem: 'C192837465',
  step: 24,
  type: 'TRANSFER',
  amount: 14850.0,
  oldbalanceOrg: 15000.0,
  newbalanceOrig: 150.0,
  oldbalanceDest: 0.0,
  newbalanceDest: 14850.0,
}

const IEEE_PRESET = {
  external_tx_id: `sim_ieee_${Date.now()}`,
  entidade_origem: 'CARD_998122',
  TransactionAmt: 3490.0,
  C1: 12.0,
  C14: 8.0,
  V156: 2.0,
  V258: 3.0,
  V294: 1.0,
}

export function SimulatorScreen() {
  const [apiKey, setApiKey] = useState('fs_live_t3mBmOfiyTKPaCqVmP0Whnl-2Nh014xQFGZbgzEic6g')
  const [payloadText, setPayloadText] = useState(JSON.stringify(PAYSIM_PRESET, null, 2))
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const runEval = async () => {
    setLoading(true)
    setError(null)
    try {
      const parsed = JSON.parse(payloadText)
      const res = await apiFetch('/v1/transactions/eval', {
        method: 'POST',
        headers: { 'X-API-Key': apiKey.trim() },
        body: JSON.stringify(parsed),
      })
      setResult(res)
    } catch (e: any) {
      setError(e.message || 'Falha ao avaliar transação.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="feature-main">
      <div className="page-heading">
        <div>
          <p className="eyebrow">INFERENCE ENGINE · POST /V1/TRANSACTIONS/EVAL</p>
          <h2>Simulador de Avaliação em Tempo Real</h2>
          <p>Dispare transações PaySim ou IEEE-CIS autenticadas por X-API-Key e inspecione a decisão do motor Expected Value.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="filter-button" onClick={() => setPayloadText(JSON.stringify({ ...PAYSIM_PRESET, external_tx_id: `sim_ps_${Date.now()}` }, null, 2))}>
            Preset PaySim (TRANSFER)
          </button>
          <button className="filter-button" onClick={() => setPayloadText(JSON.stringify({ ...IEEE_PRESET, external_tx_id: `sim_ie_${Date.now()}` }, null, 2))}>
            Preset IEEE-CIS (Cartão)
          </button>
        </div>
      </div>

      <div className="xai-layout">
        <div className="transaction-panel">
          <div className="section-title"><div><p className="eyebrow">REQUISIÇÃO DO GATEWAY</p><h3>Credencial & Payload JSON</h3></div></div>
          <label className="modal-field">
            <span>X-API-Key do Gateway</span>
            <div className="modal-input"><input value={apiKey} onChange={(e) => setApiKey(e.target.value)} /></div>
          </label>
          <label className="modal-field" style={{ marginTop: 12 }}>
            <span>Corpo JSON da Transação</span>
            <textarea
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
              style={{ minHeight: 250, fontFamily: 'var(--font-mono)', fontSize: 12 }}
            />
          </label>
          <button className="primary-cta" onClick={runEval} disabled={loading}>
            <Icon name="pulse" size={16} /> {loading ? 'Processando inferência...' : 'Executar Avaliação em Tempo Real'}
          </button>
          {error && <p className="danger-text" style={{ marginTop: 10, fontSize: 13 }}>{error}</p>}
        </div>

        <div className="explain-panel">
          <div className="section-title">
            <div><p className="eyebrow">RESPOSTA DO MOTOR</p><h3>Resultado da Decisão & Expected Loss</h3></div>
            {result && <div className="model-pill"><span className="live-dot" />{result.modelo_versao}</div>}
          </div>
          {!result ? (
            <div className="empty-state"><Icon name="pulse" size={24} /><strong>Aguardando disparo</strong><span>Clique em "Executar Avaliação em Tempo Real" para testar o pipeline.</span></div>
          ) : (
            <>
              <div className="prediction-summary">
                <div><span>DECISÃO FINAL</span><strong className={result.decisao === 'REJECTED' ? 'danger-text' : 'safe-text'}>{result.decisao}</strong></div>
                <Icon name="arrow" size={16} />
                <div><span>ORIGEM</span><strong>{result.origem_decisao}</strong></div>
                <Icon name="arrow" size={16} />
                <div className="final-score"><span>LATÊNCIA</span><strong>{result.latencia_ms} ms</strong></div>
              </div>
              <div className="signal-list" style={{ marginTop: 16 }}>
                <div><span>Fraud Score XGBoost</span><strong>{(result.fraud_score * 100).toFixed(4)}%</strong><b>{result.dominio}</b></div>
                <div><span>Expected Loss · APPROVE</span><strong className="danger-text">{formatBRL(result.expected_loss?.approve || 0)}</strong><b>Risco FN</b></div>
                <div><span>Expected Loss · REJECT</span><strong>{formatBRL(result.expected_loss?.reject || 0)}</strong><b>Custo FP</b></div>
                <div><span>Expected Loss · ANALYSIS</span><strong className="safe-text">{formatBRL(result.expected_loss?.analysis || 0)}</strong><b>Revisão</b></div>
              </div>
              <pre style={{ background: '#0b0f15', padding: 14, borderRadius: 10, fontSize: 12, color: '#25d6a5', marginTop: 16, overflowX: 'auto' }}>
                {JSON.stringify(result, null, 2)}
              </pre>
            </>
          )}
        </div>
      </div>
    </main>
  )
}