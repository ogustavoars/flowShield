import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { apiFetch, formatBRL, formatDateTime } from '../lib/api'
import { Icon } from '../components/ui'

type ReviewStatus = 'PENDENTE' | 'EM_ANALISE' | 'CONCLUIDA' | 'ALL'
type RiskFilter = 'ALL' | 'HIGH' | 'MEDIUM'

export function ReviewQueueScreen({
  onOpenDetail,
}: {
  onOpenDetail: (reviewId: string) => void
}) {
  const [status, setStatus] = useState<ReviewStatus>('PENDENTE')
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('ALL')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const isFetchingRef = useRef(false)

  const load = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return
    isFetchingRef.current = true
    if (!silent) {
      setLoading(true)
      setError(null)
    }
    try {
      const res = await apiFetch<{ total: number; items: any[] }>(
        `/v1/reviews?status=${status}&limit=50`
      )
      setItems(res.items || [])
      setTotal(res.total || 0)
    } catch (e: any) {
      if (!silent) setError(e.message)
    } finally {
      isFetchingRef.current = false
      if (!silent) setLoading(false)
    }
  }, [status])

  useEffect(() => {
    load(false)
  }, [load])

  // Atualização automática da fila a cada 8s (RF036 - AC02)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        load(true)
      }
    }, 8000)
    return () => window.clearInterval(timer)
  }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((r) => {
      const pct = Math.round((r.transacao?.fraud_score || 0) * 100)
      if (riskFilter === 'HIGH' && pct < 75) return false
      if (riskFilter === 'MEDIUM' && pct >= 75) return false
      if (!q) return true
      return (
        String(r.transacao?.external_tx_id || '').toLowerCase().includes(q) ||
        String(r.transacao?.dominio || '').toLowerCase().includes(q) ||
        String(r.transacao?.entidade_origem_mascarada || '').toLowerCase().includes(q)
      )
    })
  }, [items, search, riskFilter])

  const cycleRiskFilter = () => {
    setRiskFilter((prev) => (prev === 'ALL' ? 'HIGH' : prev === 'HIGH' ? 'MEDIUM' : 'ALL'))
  }

  const claimNext = async () => {
    setBusyId('claim')
    setError(null)
    try {
      const res = await apiFetch<{ item: any; message?: string }>('/v1/reviews/claim-next', {
        method: 'POST',
      })
      if (res.item) {
        onOpenDetail(res.item.review_id)
      } else {
        setError(res.message || 'Nenhuma revisão pendente disponível.')
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  const statusLabel = (s: string) =>
    s === 'PENDENTE' ? 'Pendente' : s === 'EM_ANALISE' ? 'Em Análise' : 'Concluído'

  return (
    <main className="review-main">
      <div className="page-heading review-heading">
        <div>
          <p className="eyebrow">HUMAN-IN-THE-LOOP · QUEUE</p>
          <h2>Fila de Revisão Manual</h2>
          <p>
            Transações retidas pela matriz de Expected Value aguardando deliberação com
            explicabilidade TreeSHAP.
          </p>
        </div>

        <div className="queue-summary">
          <span className="live-dot" />
          <p>
            <strong>{total}</strong> casos no filtro atual (sync automático 8s)
          </p>
          <i />
          <button
            className="add-entry"
            onClick={claimNext}
            disabled={busyId === 'claim'}
            style={{ height: 30, padding: '0 12px', fontSize: 11 }}
          >
            {busyId === 'claim' ? 'Alocando...' : 'Capturar Próximo Caso'}
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: 'rgba(255,94,108,.12)',
            border: '1px solid rgba(255,94,108,.35)',
            color: '#ff5e6c',
            padding: '10px 14px',
            borderRadius: 10,
            fontSize: 13,
            marginBottom: 16,
          }}
        >
          {error}
        </div>
      )}

      <div className="review-toolbar">
        <div className="status-tabs">
          {(['PENDENTE', 'EM_ANALISE', 'CONCLUIDA', 'ALL'] as ReviewStatus[]).map((st) => (
            <button
              key={st}
              className={status === st ? 'active' : ''}
              onClick={() => setStatus(st)}
            >
              {st === 'ALL' ? 'Todos' : statusLabel(st)}
              {status === st && <span>{total}</span>}
            </button>
          ))}
        </div>

        <div className="search-actions">
          <div className="search-box">
            <Icon name="search" size={14} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por ID externo, domínio ou entidade..."
            />
          </div>
          <button className="filter-button" onClick={cycleRiskFilter} title="Alternar filtro de risco">
            <Icon name="filter" size={14} />
            Risco: {riskFilter === 'ALL' ? 'Todos' : riskFilter === 'HIGH' ? 'Alto (≥75%)' : 'Médio (<75%)'}
          </button>
          <button className="filter-button" onClick={() => load(false)}>
            Atualizar
          </button>
        </div>
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>TRANSAÇÃO / DOMÍNIO</th>
                <th>DATA / HORA</th>
                <th>VALOR</th>
                <th>FRAUD SCORE</th>
                <th>RISCO</th>
                <th>STATUS</th>
                <th>DELIBERAÇÃO (XAI)</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: '#8d98a5' }}>
                    Carregando fila de revisão...
                  </td>
                </tr>
              )}
              {!loading &&
                filtered.map((r) => {
                  const tx = r.transacao
                  const pct = Math.round((tx.fraud_score || 0) * 100)
                  const isHigh = pct >= 75
                  const dt = formatDateTime(r.criado_em).split(' ')
                  return (
                    <tr key={r.review_id}>
                      <td>
                        <strong className="transaction-id">{tx.external_tx_id}</strong>
                        <span className="pix-key">
                          {tx.dominio} · {tx.entidade_origem_mascarada || '—'}
                        </span>
                      </td>
                      <td>
                        <span className="date">{dt[0]}</span>
                        <span className="time">{dt[1] || ''}</span>
                      </td>
                      <td className="money">{formatBRL(tx.valor)}</td>
                      <td>
                        <div className="score-cell">
                          <strong className={isHigh ? 'score-high' : 'score-medium'}>{pct}%</strong>
                          <span className="score-track">
                            <i
                              className={isHigh ? 'high' : 'medium'}
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`risk-badge risk-badge--${isHigh ? 'high' : 'medium'}`}>
                          <i />
                          {isHigh ? 'ALTO' : 'MÉDIO'}
                        </span>
                      </td>
                      <td>
                        <span className={`status status--${statusLabel(r.status).toLowerCase().replace(' ', '-')}`}>
                          <i />
                          {r.status === 'CONCLUIDA'
                            ? `Concluído (${r.decisao_final})`
                            : statusLabel(r.status)}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions">
                          {r.status !== 'CONCLUIDA' && (
                            <>
                              <button
                                className="approve"
                                title="Inspecionar XAI e Aprovar com justificativa (RF038/RF040)"
                                onClick={() => onOpenDetail(r.review_id)}
                              >
                                <Icon name="check" size={14} />
                              </button>
                              <button
                                className="block"
                                title="Inspecionar XAI e Rejeitar com justificativa (RF039/RF040)"
                                onClick={() => onOpenDetail(r.review_id)}
                              >
                                <Icon name="x" size={14} />
                              </button>
                            </>
                          )}
                          <button className="details" onClick={() => onOpenDetail(r.review_id)}>
                            <span>XAI</span> Periciar caso
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length === 0 && (
          <div className="empty-state">
            <strong>Nenhum caso encontrado neste filtro</strong>
            <span>Altere a aba de status ou envie transações na zona de incerteza para /v1/transactions/eval.</span>
          </div>
        )}

        <div className="table-footer">
          <p>
            Exibindo <strong>{filtered.length}</strong> de <strong>{total}</strong> registros
          </p>
        </div>
      </div>
    </main>
  )
}