import React, { useEffect, useState } from 'react'
import { apiFetch, AuthUser, clearSession, getStoredToken, getStoredUser } from './lib/api'
import { AppSidebar, NavKey } from './components/ui'
import { LoginScreen } from './screens/LoginScreen'
import { DashboardScreen } from './screens/DashboardScreen'
import { ReviewQueueScreen } from './screens/ReviewQueueScreen'
import { CaseInvestigationScreen } from './screens/CaseInvestigationScreen'
import { SimulatorScreen } from './screens/SimulatorScreen'
import { CostRulesScreen, GatewaysScreen, RestrictionsScreen } from './screens/GovernanceScreens'
import { AuditScreen, MlopsScreen, SurgeAlertsScreen } from './screens/MlopsAuditScreens'
import { UsersScreen } from './screens/UsersScreen'

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => (getStoredToken() ? getStoredUser() : null))
  const [active, setActive] = useState<NavKey>('dashboard')
  const [selectedReview, setSelectedReview] = useState<any>(null)
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    const onUnauth = () => setUser(null)
    window.addEventListener('flowshield:unauthorized', onUnauth)
    return () => window.removeEventListener('flowshield:unauthorized', onUnauth)
  }, [])

  useEffect(() => {
    if (!user) return
    apiFetch('/v1/observability/dashboard?hours=0')
      .then((d) => setPendingCount(Number(d?.kpis?.fila_revisao_pendente || 0)))
      .catch(() => {})
  }, [user, active])

  if (!user) {
    return <LoginScreen onLogin={(u) => setUser(u)} />
  }

  const handleLogout = () => {
    clearSession()
    setUser(null)
  }

  return (
    <section className="ops-screen">
      <AppSidebar
        user={user}
        active={active}
        pendingCount={pendingCount}
        onSelect={(key) => setActive(key)}
        onLogout={handleLogout}
      />
      <main className="dashboard-main">
        {active === 'dashboard' && <DashboardScreen onNavigate={(tab) => setActive(tab)} />}
        {active === 'simulator' && <SimulatorScreen user={user} />}
        {active === 'review' && (
          <ReviewQueueScreen
            user={user}
            onSelectReview={(rev) => {
              setSelectedReview(rev)
              setActive('xai')
            }}
          />
        )}
        {active === 'xai' && (
          <CaseInvestigationScreen
            user={user}
            review={selectedReview}
            onSelectReview={(rev) => setSelectedReview(rev)}
            onBack={() => setActive('review')}
            onResolved={(updated) => {
              setSelectedReview(updated)
              setActive('review')
            }}
          />
        )}
        {active === 'expected-value' && <CostRulesScreen user={user} />}
        {active === 'restrictions' && <RestrictionsScreen user={user} />}
        {active === 'gateways' && <GatewaysScreen user={user} />}
        {active === 'mlops' && <MlopsScreen user={user} />}
        {active === 'audit' && <AuditScreen user={user} />}
        {active === 'alerts' && <SurgeAlertsScreen user={user} />}
        {active === 'users' && <UsersScreen user={user} />}
      </main>
    </section>
  )
}