import React, { useState } from 'react'
import { apiFetch, AuthUser, saveSession } from '../lib/api'
import { Brand, Icon } from '../components/ui'

export function LoginScreen({ onLogin }: { onLogin: (user: AuthUser) => void }) {
  const [email, setEmail] = useState('admin@flowshield.local')
  const [senha, setSenha] = useState('Admin@12345')
  const [visible, setVisible] = useState(false)
  const [environment, setEnvironment] = useState('Produção — Live')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await apiFetch<{ access_token: string; user: AuthUser }>('/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, senha }),
      })
      saveSession(res.access_token, res.user)
      onLogin(res.user)
    } catch (err: any) {
      setError(err.message || 'Falha na autenticação.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="login-screen" id="login">
      <div className="grid-plane" />
      <div className="login-glow login-glow--one" />
      <div className="login-glow login-glow--two" />
      <div className="login-shell">
        <header className="login-header">
          <Brand />
          <div className="encrypted-badge"><span><Icon name="lock" size={13} /></span> 256-bit Encrypted Session</div>
        </header>
        <div className="login-card">
          <div className="login-kicker"><span className="live-dot" />AMBIENTE SEGURO · RBAC</div>
          <h1>Acesse o centro de operações</h1>
          <p className="login-subtitle">Autentique suas credenciais para monitorar e responder a riscos em tempo real.</p>
          <form onSubmit={handleSubmit}>
            <label className="field">
              <span>E-mail empresarial</span>
              <span className="input-wrap">
                <svg viewBox="0 0 24 24" className="field-icon"><path d="M4 6h16v12H4zM4 7l8 6 8-6" /></svg>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="E-mail empresarial" />
                <span className="verified"><Icon name="check" size={12} /></span>
              </span>
            </label>
            <label className="field">
              <span>Senha criptografada</span>
              <span className="input-wrap">
                <Icon name="lock" size={16} />
                <input type={visible ? 'text' : 'password'} required value={senha} onChange={(e) => setSenha(e.target.value)} aria-label="Senha criptografada" />
                <button className="input-action" type="button" onClick={() => setVisible(!visible)}>
                  <Icon name={visible ? 'eyeOff' : 'eye'} size={17} />
                </button>
              </span>
            </label>
            <label className="field">
              <span>Ambiente</span>
              <span className="input-wrap select-wrap">
                <span className={`environment-dot ${environment.startsWith('Homologação') ? 'environment-dot--stage' : ''}`} />
                <select value={environment} onChange={(e) => setEnvironment(e.target.value)}>
                  <option>Produção — Live</option>
                  <option>Homologação — Staging</option>
                </select>
                <Icon name="chevron" size={16} />
              </span>
            </label>
            {error && <p className="danger-text" style={{ fontSize: 13 }}>{error}</p>}
            <button className="primary-cta" type="submit" disabled={loading}>
              {loading ? 'Autenticando...' : 'Autenticar e Acessar Backoffice'} <Icon name="arrow" size={18} />
            </button>
          </form>
          <div className="security-note"><Icon name="shield" size={15} /> Sua sessão será protegida por JWT RBAC e registrada na auditoria LGPD.</div>
        </div>
        <footer className="access-footer">
          <div><span className="access-icon"><Icon name="lock" size={14} /></span><p><strong>Controle de acesso baseado em perfis</strong><br />Permissões granulares e trilha de auditoria completa</p></div>
          <div className="role-list"><span>ANALISTA</span><i /><span>ADMIN</span><i /><span>AUDITOR</span></div>
        </footer>
      </div>
    </section>
  )
}