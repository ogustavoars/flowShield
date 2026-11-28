import React, { useEffect, useState } from 'react'
import { apiFetch, AuthUser, formatBRL, formatDateTime } from '../lib/api'
import { Icon, ProductHeader } from '../components/ui'

export function CostRulesScreen({ user }: { user: AuthUser }) {
  const [rules, setRules] = useState<any[]>([])
  const [dominio, setDominio] = useState<'PAYSIM' | 'IEEE_CIS'>('PAYSIM')
  const [fnMult, setFnMult] = useState(1.0)
  const [fpFixo, setFpFixo] = useState(50.0)
  const [revisaoManual, setRevisaoManual] = useState(15.0)
  const [threshAprov, setThreshAprov] = useState(0.25)
  const [threshRej, setThreshRej] = useState(0.75)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    const list = await apiFetch<any[]>('/v1/governance/cost-rules')
    setRules(list || [])
    const active = (list || []).find((r) => r.dominio === dominio && r.ativa) || (list || []).find((r) => r.dominio === dominio)
    if (active) {
      setFnMult(Number(active.custo_fn_multiplicador))
      setFpFixo(Number(active.custo_fp_fixo))
      setRevisaoManual(Number(active.custo_revisao_manual))
      setThreshAprov(Number(active.threshold_aprovacao))
      setThreshRej(Number(active.threshold_rejeicao))
    }
  }

  useEffect(() => {
    load().catch(() => {})
  }, [dominio])

  const handleSave = async () => {
    setError('')
    try {
      await apiFetch('/v1/governance/cost-rules', {
        method: 'POST',
        body: JSON.stringify({
          dominio,
          custo_fn_multiplicador: Number(fnMult),
          custo_fp_fixo: Number(fpFixo),
          custo_revisao_manual: Number(revisaoManual),
          threshold_aprovacao: Number(threshAprov),
          threshold_rejeicao: Number(threshRej),
        }),
      })
      setSaved(true)
      load()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const activeRule = rules.find((r) => r.dominio === dominio && r.ativa)

  return (
    <>
      <ProductHeader current="Expected Value Framework" parent="Motor de Decisão" user={user} />
      <main className="feature-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">ESTRATÉGIA ECONÔMICA · VERSIONAMENTO IMUTÁVEL</p>
            <h2>Expected Value Framework</h2>
            <p>Parametrize custos de Falso Negativo, Falso Positivo, Revisão Manual e limiares de corte no banco.</p>
          </div>
          <div className="framework-actions">
            <select
              value={dominio}
              onChange={(e) => { setDominio(e.target.value as 'PAYSIM' | 'IEEE_CIS'); setSaved(false) }}
              style={{ background: '#10151d', border: '1px solid #222b36', color: '#f1f5f5', padding: '8px 12px', borderRadius: 8, fontSize: 12 }}
            >
              <option value="PAYSIM">Domínio PAYSIM</option>
              <option value="IEEE_CIS">Domínio IEEE_CIS</option>
            </select>
            <span className={saved ? 'save-state save-state--done' : 'save-state'}>
              <i />{saved ? 'Persistido no PostgreSQL' : 'Edição pendente'}
            </span>
            <button className="save-framework" onClick={handleSave}>
              <Icon name="check" size={15} />Salvar Nova Versão
            </button>
          </div>
        </div>

        {error && <p className="danger-text" style={{ marginBottom: 12, fontSize: 12 }}>{error}</p>}

        <div className="framework-layout">
          <div className="framework-main">
            <div className="panel matrix-card">
              <div className="section-title">
                <div>
                  <p className="eyebrow">MATRIZ DINÂMICA DE CUSTOS</p>
                  <h3>Política econômica ativa ({dominio})</h3>
                  <span>Decisão minimiza Expected Loss: min(EL_Approve, EL_Reject, EL_Analysis) com cache invalidado no Redis.</span>
                </div>
                <span className="version-badge">VERSÃO {activeRule?.versao ?? 1}</span>
              </div>
              <div className="matrix-wrap">
                <div className="axis-label axis-label--y">SCORE PREDITIVO DE RISCO <Icon name="arrow" size={13} /></div>
                <div className="risk-matrix">
                  <div className="quadrant quadrant--critical">
                    <span className="quad-code">Q1</span>
                    <div><strong>Score ≥ {(threshRej * 100).toFixed(0)}%</strong><p>EL_Reject &lt; EL_Approve e EL_Analysis</p></div>
                    <strong className="danger-text">Hard Block (REJECTED)</strong>
                    <small>Custo FN = {fnMult.toFixed(2)} × Valor</small>
                  </div>
                  <div className="quadrant quadrant--monitor">
                    <span className="quad-code">Q2</span>
                    <div><strong>Baixo Valor + Score Intermediário</strong><p>Perda esperada menor que atrito</p></div>
                    <strong>Aprovação Econômica</strong>
                    <small>Custo FP = {formatBRL(fpFixo)}</small>
                  </div>
                  <div className="quadrant quadrant--review">
                    <span className="quad-code">Q3</span>
                    <div><strong>Zona Cinzenta ({(threshAprov * 100).toFixed(0)}% – {(threshRej * 100).toFixed(0)}%)</strong><p>Encaminhado para fila humana</p></div>
                    <strong style={{ color: '#f3b64b' }}>Fila de Revisão (ANALYSIS)</strong>
                    <small>Custo Revisão = {formatBRL(revisaoManual)}</small>
                  </div>
                  <div className="quadrant quadrant--clear">
                    <span className="quad-code">Q4</span>
                    <div><strong>Score ≤ {(threshAprov * 100).toFixed(0)}%</strong><p>Aprovação direta sem fricção</p></div>
                    <strong className="safe-text">Aprovar (APPROVED)</strong>
                    <small>V{activeRule?.versao ?? 1} ativa</small>
                  </div>
                </div>
                <div className="axis-label axis-label--x">VALOR MONETÁRIO (R$) <Icon name="arrow" size={13} /></div>
              </div>
            </div>

            <div className="thresholds">
              <article className="panel threshold-card">
                <div>
                  <span className="threshold-icon">×</span>
                  <p><strong>Multiplicador Falso Negativo (FN)</strong><small>Fator aplicado sobre o valor da fraude não detectada.</small></p>
                  <output>{fnMult.toFixed(2)}x</output>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="5"
                  step="0.1"
                  value={fnMult}
                  onChange={(e) => { setFnMult(Number(e.target.value)); setSaved(false) }}
                  style={{ '--range-progress': `${((fnMult - 0.5) / 4.5) * 100}%` } as React.CSSProperties}
                />
                <div className="range-labels"><span>0.5x</span><span>5.0x</span></div>
              </article>

              <article className="panel threshold-card">
                <div>
                  <span className="threshold-icon threshold-icon--score">R$</span>
                  <p><strong>Custo Falso Positivo (FP)</strong><small>Custo de atrito por bloquear um cliente legítimo.</small></p>
                  <output>{formatBRL(fpFixo)}</output>
                </div>
                <input
                  type="range"
                  min="5"
                  max="500"
                  step="5"
                  value={fpFixo}
                  onChange={(e) => { setFpFixo(Number(e.target.value)); setSaved(false) }}
                  style={{ '--range-progress': `${((fpFixo - 5) / 495) * 100}%` } as React.CSSProperties}
                />
                <div className="range-labels"><span>R$ 5</span><span>R$ 500</span></div>
              </article>
            </div>
          </div>

          <aside className="simulation-card">
            <div className="simulation-header">
              <span><Icon name="pulse" size={17} /></span>
              <div><p className="eyebrow">PARÂMETROS PERSISTIDOS</p><h3>Revisão & Limiares</h3></div>
              <b>V{activeRule?.versao ?? 1}</b>
            </div>
            <div className="simulation-period"><span>DOMÍNIO SELECIONADO</span><strong>{dominio}</strong></div>
            <div className="impact-primary">
              <span>CUSTO POR ANÁLISE HUMANA</span>
              <strong>{formatBRL(revisaoManual)}</strong>
              <p><Icon name="trend" size={13} />Ajuste abaixo antes de salvar</p>
            </div>
            <div style={{ padding: '10px 0', display: 'grid', gap: 10 }}>
              <label style={{ fontSize: 11, color: '#9fb0bf' }}>
                Custo Revisão Manual: {formatBRL(revisaoManual)}
                <input type="range" min="1" max="150" step="1" value={revisaoManual} onChange={(e) => { setRevisaoManual(Number(e.target.value)); setSaved(false) }} style={{ width: '100%' }} />
              </label>
              <label style={{ fontSize: 11, color: '#9fb0bf' }}>
                Threshold Aprovação: {(threshAprov * 100).toFixed(0)}%
                <input type="range" min="0.05" max="0.60" step="0.01" value={threshAprov} onChange={(e) => { setThreshAprov(Number(e.target.value)); setSaved(false) }} style={{ width: '100%' }} />
              </label>
              <label style={{ fontSize: 11, color: '#9fb0bf' }}>
                Threshold Rejeição: {(threshRej * 100).toFixed(0)}%
                <input type="range" min="0.40" max="0.98" step="0.01" value={threshRej} onChange={(e) => { setThreshRej(Number(e.target.value)); setSaved(false) }} style={{ width: '100%' }} />
              </label>
            </div>
            <div className="impact-list">
              <div><span>Histórico de versões</span><strong>{rules.filter((r) => r.dominio === dominio).length}</strong></div>
              <div><span>Última atualização</span><strong>{formatDateTime(activeRule?.criado_em)}</strong></div>
            </div>
            <div className="simulation-disclaimer"><Icon name="clock" size={13} />Cada salvamento cria uma nova versão ativa e invalida o cache Redis.</div>
          </aside>
        </div>
      </main>
    </>
  )
}

export function RestrictionsScreen({ user }: { user: AuthUser }) {
  const [items, setItems] = useState<any[]>([])
  const [activeList, setActiveList] = useState<'WHITELIST' | 'BLACKLIST'>('BLACKLIST')
  const [tipoEntidade, setTipoEntidade] = useState<'CONTA_ORIGEM' | 'CPF_HASH' | 'CARTAO_BIN' | 'IP'>('CONTA_ORIGEM')
  const [valor, setValor] = useState('')
  const [motivo, setMotivo] = useState('')
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState('')

  const load = async () => setItems((await apiFetch<any[]>('/v1/governance/restrictions')) || [])
  useEffect(() => { load().catch(() => {}) }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!valor.trim() || !motivo.trim()) return
    setError('')
    try {
      await apiFetch('/v1/governance/restrictions', {
        method: 'POST',
        body: JSON.stringify({
          tipo_lista: activeList,
          tipo_entidade: tipoEntidade,
          valor: valor.trim(),
          motivo: motivo.trim(),
        }),
      })
      setValor('')
      setMotivo('')
      setModalOpen(false)
      load()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleDelete = async (id: string) => {
    await apiFetch(`/v1/governance/restrictions/${id}`, { method: 'DELETE' })
    load()
  }

  const whitelistCount = items.filter((i) => i.tipo_lista === 'WHITELIST').length
  const blacklistCount = items.filter((i) => i.tipo_lista === 'BLACKLIST').length
  const rows = items.filter(
    (i) =>
      i.tipo_lista === activeList &&
      `${i.valor_mascarado || ''} ${i.motivo || ''} ${i.tipo_entidade || ''}`.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <>
      <ProductHeader current="Listas de Restrição" parent="Administração" user={user} />
      <main className="feature-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">GOVERNANÇA & CONTROLE · HASH SHA-256</p>
            <h2>Gestão de listas de restrição</h2>
            <p>Gerencie exceções (Whitelist) e bloqueios determinísticos (Blacklist) aplicados antes da inferência ML.</p>
          </div>
          <button className="add-entry" onClick={() => setModalOpen(true)}>+ Adicionar Nova Entrada</button>
        </div>

        <div className="list-tabs">
          <button className={activeList === 'WHITELIST' ? 'active' : ''} onClick={() => setActiveList('WHITELIST')}>
            <span className="list-tab-icon allow"><Icon name="check" size={14} /></span>
            <p><strong>Whitelist</strong><small>Entidades permitidas</small></p>
            <b>{whitelistCount}</b>
          </button>
          <button className={activeList === 'BLACKLIST' ? 'active' : ''} onClick={() => setActiveList('BLACKLIST')}>
            <span className="list-tab-icon deny"><Icon name="x" size={14} /></span>
            <p><strong>Blacklist</strong><small>Entidades bloqueadas</small></p>
            <b>{blacklistCount}</b>
          </button>
        </div>

        <div className="list-toolbar">
          <label className="search-box">
            <Icon name="search" size={17} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por valor mascarado ou motivo..." />
          </label>
        </div>

        <div className="table-card restriction-table">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>TIPO</th>
                  <th>VALOR CADASTRADO</th>
                  <th>MOTIVO</th>
                  <th>DATA DE INCLUSÃO</th>
                  <th>STATUS</th>
                  <th>AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.id}>
                    <td><span className={`entity-type entity-type--${index % 4}`}><Icon name="lock" size={13} />{row.tipo_entidade}</span></td>
                    <td><strong className="entity-value">{row.valor_mascarado}</strong></td>
                    <td><span className="reason">{row.motivo}</span></td>
                    <td><span className="date">{formatDateTime(row.criado_em)}</span></td>
                    <td><span className="no-expiry"><i />Ativo no Redis</span></td>
                    <td>
                      <button className="block" title="Remover" onClick={() => handleDelete(row.id)}>
                        <Icon name="x" size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && (
              <div className="empty-state">
                <Icon name="shield" size={22} />
                <strong>Nenhuma entrada ativa em {activeList}</strong>
                <span>Clique em "+ Adicionar Nova Entrada" para cadastrar.</span>
              </div>
            )}
          </div>
          <div className="table-footer">
            <p>Exibindo <strong>{rows.length}</strong> entradas ativas</p>
            <p>Armazenamento com hash SHA-256 e mascaramento LGPD</p>
          </div>
        </div>
      </main>

      {modalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="entry-modal">
            <div className="modal-header">
              <div>
                <span className="modal-shield"><Icon name="shield" size={17} /></span>
                <p><strong>Nova Entrada na {activeList}</strong><small>Aplicação imediata no motor de decisão.</small></p>
              </div>
              <button onClick={() => setModalOpen(false)} aria-label="Fechar"><Icon name="x" size={18} /></button>
            </div>
            <form onSubmit={handleAdd}>
              <label className="modal-field">
                <span>Tipo de Entidade <b>*</b></span>
                <div className="modal-input">
                  <select value={tipoEntidade} onChange={(e) => setTipoEntidade(e.target.value as any)}>
                    <option value="CONTA_ORIGEM">CONTA_ORIGEM (Conta / ID)</option>
                    <option value="CPF_HASH">CPF_HASH (CPF / CNPJ)</option>
                    <option value="CARTAO_BIN">CARTAO_BIN (BIN do Cartão)</option>
                    <option value="IP">IP (Endereço IP)</option>
                  </select>
                  <Icon name="chevron" size={15} />
                </div>
              </label>
              <label className="modal-field">
                <span>Valor <b>*</b></span>
                <div className="modal-input">
                  <input required value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Ex: C192837465 ou 192.168.0.10" />
                </div>
                <small>Convertido em hash SHA-256 no servidor antes da persistência.</small>
              </label>
              <label className="modal-field">
                <span>Motivação <b>*</b></span>
                <textarea required minLength={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Descreva o motivo operacional..." />
              </label>
              {error && <p className="danger-text" style={{ fontSize: 12 }}>{error}</p>}
              <div className="modal-footer">
                <button type="button" onClick={() => setModalOpen(false)}>Cancelar</button>
                <button type="submit"><Icon name="lock" size={14} />Salvar na {activeList}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export function GatewaysScreen({ user }: { user: AuthUser }) {
  const [gateways, setGateways] = useState<any[]>([])
  const [createOpen, setCreateOpen] = useState(false)
  const [nome, setNome] = useState('')
  const [rps, setRps] = useState(500)
  const [burst, setBurst] = useState(1000)
  const [newKey, setNewKey] = useState<string | null>(null)
  const [createdName, setCreatedName] = useState('')
  const [copied, setCopied] = useState(false)

  const load = async () => setGateways((await apiFetch<any[]>('/v1/governance/gateways')) || [])
  useEffect(() => { load().catch(() => {}) }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) return
    const res = await apiFetch('/v1/governance/gateways', {
      method: 'POST',
      body: JSON.stringify({ nome: nome.trim(), rate_limit_rps: Number(rps), burst_capacity: Number(burst) }),
    })
    setCreatedName(nome.trim())
    setNewKey(res.api_key_once)
    setNome('')
    setCreateOpen(false)
    load()
  }

  const toggleGateway = async (gw: any) => {
    await apiFetch(`/v1/governance/gateways/${gw.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ ativo: !gw.ativo }),
    })
    load()
  }

  const copyKey = async () => {
    if (!newKey) return
    await navigator.clipboard?.writeText(newKey)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  const activeGateways = gateways.filter((g) => g.ativo)
  const totalRps = activeGateways.reduce((acc, g) => acc + Number(g.rate_limit_rps || 0), 0)
  const totalBurst = activeGateways.reduce((acc, g) => acc + Number(g.burst_capacity || 0), 0)

  return (
    <>
      <ProductHeader current="Gateways & API Keys" parent="Integrações" user={user} />
      <main className="feature-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">INTEGRAÇÕES B2B · TOKEN BUCKET</p>
            <h2>Gateways parceiros</h2>
            <p>Gerencie clientes integrados, limites de vazão (RPS/Burst) e credenciais da API FlowShield.</p>
          </div>
          <button className="add-entry" onClick={() => setCreateOpen(true)}>+ Cadastrar Novo Gateway</button>
        </div>

        <div className="gateway-stats">
          <article><span className="metric-icon metric-icon--green"><Icon name="grid" size={16} /></span><p><span>GATEWAYS ATIVOS</span><strong>{String(activeGateways.length).padStart(2, '0')}</strong><small>de {gateways.length} cadastrados</small></p></article>
          <article><span className="metric-icon metric-icon--blue"><Icon name="pulse" size={16} /></span><p><span>VAZÃO AGREGADA</span><strong>{totalRps.toLocaleString('pt-BR')} RPS</strong><small>soma dos gateways ativos</small></p></article>
          <article><span className="metric-icon metric-icon--purple"><Icon name="lock" size={16} /></span><p><span>BURST AGREGADO</span><strong>{totalBurst.toLocaleString('pt-BR')}</strong><small>capacidade máxima de pico</small></p></article>
          <article><span className="gateway-uptime"><i /></span><p><span>ENDPOINTS</span><strong>{gateways.length > 0 ? 'PRONTO' : 'SEM GATEWAY'}</strong><small>autenticação via X-API-Key</small></p></article>
        </div>

        <div className="table-card restriction-table gateways-table">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>CLIENTE / GATEWAY</th>
                  <th>PREFIXO KEY</th>
                  <th>RATE LIMIT</th>
                  <th>STATUS</th>
                  <th>CRIADO EM</th>
                </tr>
              </thead>
              <tbody>
                {gateways.map((gw, index) => {
                  const initials = gw.nome.split(' ').map((p: string) => p[0]).join('').slice(0, 2).toUpperCase()
                  return (
                    <tr key={gw.id}>
                      <td>
                        <div className="gateway-client">
                          <span className={`client-logo client-logo--${index % 5}`}>{initials}</span>
                          <p><strong>{gw.nome}</strong><small>ID: {String(gw.id).slice(0, 8)}</small></p>
                        </div>
                      </td>
                      <td><span className="gateway-id">{gw.key_prefix}••••••••</span></td>
                      <td><strong>{gw.rate_limit_rps} req/s</strong> <small style={{ color: '#8d98a5' }}>(burst {gw.burst_capacity})</small></td>
                      <td>
                        <label className="toggle-control">
                          <input type="checkbox" checked={!!gw.ativo} onChange={() => toggleGateway(gw)} />
                          <span /><b>{gw.ativo ? 'Ativo' : 'Inativo'}</b>
                        </label>
                      </td>
                      <td><span className="date">{formatDateTime(gw.criado_em)}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="table-footer">
            <p>Exibindo <strong>{gateways.length} gateways</strong> cadastrados</p>
            <span className="api-health"><i />Sincronizado com PostgreSQL e Redis</span>
          </div>
        </div>
      </main>

      {createOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="entry-modal">
            <div className="modal-header">
              <div><span className="modal-shield"><Icon name="lock" size={17} /></span><p><strong>Cadastrar Novo Gateway</strong><small>Gera uma API Key única para ingestão transacional.</small></p></div>
              <button onClick={() => setCreateOpen(false)}><Icon name="x" size={18} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <label className="modal-field"><span>Nome do Parceiro <b>*</b></span><div className="modal-input"><input required minLength={3} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: NovaCart Commerce" /></div></label>
              <label className="modal-field"><span>Rate Limit (RPS) <b>*</b></span><div className="modal-input"><input type="number" min="10" max="20000" required value={rps} onChange={(e) => setRps(Number(e.target.value))} /></div></label>
              <label className="modal-field"><span>Burst Capacity <b>*</b></span><div className="modal-input"><input type="number" min="20" max="50000" required value={burst} onChange={(e) => setBurst(Number(e.target.value))} /></div></label>
              <div className="modal-footer">
                <button type="button" onClick={() => setCreateOpen(false)}>Cancelar</button>
                <button type="submit"><Icon name="lock" size={14} />Emitir API Key</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {newKey && (
        <div className="modal-overlay api-key-overlay" role="dialog" aria-modal="true">
          <div className="api-key-modal">
            <div className="api-key-success">
              <span><Icon name="check" size={20} /></span>
              <div><p className="eyebrow">CREDENCIAL EMITIDA</p><h3>API Key gerada com sucesso</h3><small>Gateway {createdName}</small></div>
              <button onClick={() => setNewKey(null)}><Icon name="x" size={18} /></button>
            </div>
            <div className="one-time-warning"><Icon name="shield" size={16} /><p><strong>Esta chave será exibida uma única vez</strong><span>Copie agora para testar no Simulador Real-Time ou integrar seu gateway.</span></p></div>
            <div className="token-block">
              <div><span>API KEY · LIVE</span><strong>{newKey}</strong></div>
              <button onClick={copyKey}><Icon name={copied ? 'check' : 'external'} size={15} />{copied ? 'Chave copiada' : 'Copiar Chave'}</button>
            </div>
            <div className="key-footer"><p><Icon name="lock" size={13} />Apenas o hash SHA-256 fica armazenado no banco.</p><button onClick={() => setNewKey(null)}>Concluído</button></div>
          </div>
        </div>
      )}
    </>
  )
}