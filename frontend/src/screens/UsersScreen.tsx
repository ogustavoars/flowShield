import React, { useEffect, useState } from 'react'
import { apiFetch, AuthUser } from '../lib/api'
import { Icon, ProductHeader } from '../components/ui'

export function UsersScreen({ user }: { user: AuthUser }) {
  const [users, setUsers] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [perfilNome, setPerfilNome] = useState('ANALISTA_FRAUDE')
  const [modalOpen, setModalOpen] = useState(false)
  const [msg, setMsg] = useState('')

  const load = async () => {
    const [u, r] = await Promise.all([apiFetch('/v1/users'), apiFetch('/v1/users/roles')])
    setUsers(u || [])
    setRoles(r || [])
  }

  useEffect(() => { load().catch(() => {}) }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg('')
    try {
      await apiFetch('/v1/users', {
        method: 'POST',
        body: JSON.stringify({ nome, email, senha, perfil_nome: perfilNome }),
      })
      setNome('')
      setEmail('')
      setSenha('')
      setModalOpen(false)
      setMsg('Operador criado e registrado na trilha de auditoria.')
      load()
    } catch (err: any) {
      setMsg(err.message)
    }
  }

  const toggleUser = async (u: any) => {
    await apiFetch(`/v1/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ ativo: !u.ativo }) })
    load()
  }

  return (
    <>
      <ProductHeader current="Operadores & RBAC" parent="Administração" user={user} />
      <main className="feature-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">CONTROLE DE ACESSO · RBAC</p>
            <h2>Operadores e perfis de permissão</h2>
            <p>Gerencie analistas, gestores e auditores com controle granular de permissões.</p>
          </div>
          <button className="add-entry" onClick={() => setModalOpen(true)}>+ Novo Operador</button>
        </div>

        {msg && <div className="modal-alert" style={{ marginBottom: 14 }}><Icon name="shield" size={15} /><p><strong>RBAC</strong><span>{msg}</span></p></div>}

        <div className="table-card restriction-table">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>OPERADOR</th>
                  <th>E-MAIL</th>
                  <th>PERFIL RBAC</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.nome}</strong></td>
                    <td><span className="gateway-id">{u.email}</span></td>
                    <td><span className="status-chip">{u.perfil}</span></td>
                    <td>
                      <label className="toggle-control">
                        <input type="checkbox" checked={!!u.ativo} onChange={() => toggleUser(u)} />
                        <span /><b>{u.ativo ? 'Ativo' : 'Inativo'}</b>
                      </label>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {modalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="entry-modal">
            <div className="modal-header">
              <div><span className="modal-shield"><Icon name="lock" size={17} /></span><p><strong>Cadastrar Operador</strong><small>Acesso imediato conforme perfil RBAC.</small></p></div>
              <button onClick={() => setModalOpen(false)}><Icon name="x" size={18} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <label className="modal-field"><span>Nome Completo <b>*</b></span><div className="modal-input"><input required value={nome} onChange={(e) => setNome(e.target.value)} /></div></label>
              <label className="modal-field"><span>E-mail Corporativo <b>*</b></span><div className="modal-input"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div></label>
              <label className="modal-field"><span>Senha Inicial <b>*</b></span><div className="modal-input"><input type="password" required minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} /></div></label>
              <label className="modal-field">
                <span>Perfil RBAC <b>*</b></span>
                <div className="modal-input">
                  <select value={perfilNome} onChange={(e) => setPerfilNome(e.target.value)}>
                    {(roles.length ? roles : [{ nome: 'ADMIN' }, { nome: 'ANALISTA_FRAUDE' }, { nome: 'AUDITOR' }]).map((r: any) => (
                      <option key={r.nome} value={r.nome}>{r.nome}</option>
                    ))}
                  </select>
                  <Icon name="chevron" size={15} />
                </div>
              </label>
              <div className="modal-footer">
                <button type="button" onClick={() => setModalOpen(false)}>Cancelar</button>
                <button type="submit"><Icon name="check" size={14} />Criar Operador</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}