import React, { useEffect, useState } from "react";
import { ShieldAlert, LayoutDashboard, ListChecks, Cpu, Zap, Sliders, ShieldBan, Key, Activity, FileCheck2, Users, LogOut } from "lucide-react";
import { LoginScreen } from "./screens/LoginScreen";
import { DashboardScreen } from "./screens/DashboardScreen";
import { ReviewQueueScreen } from "./screens/ReviewQueueScreen";
import { CaseInvestigationScreen } from "./screens/CaseInvestigationScreen";
import { SimulatorScreen } from "./screens/SimulatorScreen";
import { CostRulesScreen, RestrictionsScreen, GatewaysScreen } from "./screens/GovernanceScreens";
import { MlopsScreen, AuditScreen } from "./screens/MlopsAuditScreens";
import { UsersScreen } from "./screens/UsersScreen";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard Operacional", icon: LayoutDashboard, perm: "dashboard:read" },
  { id: "queue", label: "Fila de Revisão Manual", icon: ListChecks, perm: "reviews:read" },
  { id: "shap", label: "Perícia & TreeSHAP", icon: Cpu, perm: "reviews:read" },
  { id: "simulator", label: "Simulador Real-Time", icon: Zap, perm: "dashboard:read" },
  { id: "cost", label: "Matriz Expected Value", icon: Sliders, perm: "cost_rules:write" },
  { id: "lists", label: "Whitelist & Blacklist", icon: ShieldBan, perm: "restrictions:write" },
  { id: "gateways", label: "Gateways & Rate Limit", icon: Key, perm: "*" },
  { id: "mlops", label: "MLOps, Drift & Hot-Swap", icon: Activity, perm: "models:read" },
  { id: "audit", label: "Auditoria & LGPD", icon: FileCheck2, perm: "audit:read" },
  { id: "users", label: "Usuários & RBAC", icon: Users, perm: "*" },
];

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("flowshield_token"));
  const [user, setUser] = useState<any>(() => { const raw = localStorage.getItem("flowshield_user"); return raw ? JSON.parse(raw) : null; });
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedReview, setSelectedReview] = useState<any>(null);

  useEffect(() => {
    const onUnauth = () => { setToken(null); setUser(null); };
    window.addEventListener("flowshield:unauthorized", onUnauth);
    return () => window.removeEventListener("flowshield:unauthorized", onUnauth);
  }, []);

  if (!token || !user) {
    return <LoginScreen onLoginSuccess={(t, u) => { setToken(t); setUser(u); }} />;
  }

  const perms: string[] = user.permissoes || [];
  const allowedNav = NAV_ITEMS.filter((item) => perms.includes("*") || perms.includes(item.perm));
  const handleLogout = () => { localStorage.removeItem("flowshield_token"); localStorage.removeItem("flowshield_user"); setToken(null); setUser(null); };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400"><ShieldAlert className="w-5 h-5" /></div>
            <div><h1 className="text-sm font-bold text-white">FlowShield</h1><span className="text-[10px] text-emerald-400 font-mono">Anti-Fraud v1.0</span></div>
          </div>
          <nav className="p-3 space-y-1">
            {allowedNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${active ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/30" : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"}`}>
                  <Icon className="w-4 h-4 shrink-0" /><span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="text-xs"><p className="font-semibold text-white truncate">{user.nome}</p><span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-mono">{user.perfil}</span></div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-xs text-slate-300 hover:text-white transition"><LogOut className="w-3.5 h-3.5" /> Encerrar Sessão</button>
        </div>
      </aside>
      <main className="flex-1 p-6 overflow-y-auto">
        {activeTab === "dashboard" && <DashboardScreen onNavigate={setActiveTab} />}
        {activeTab === "queue" && <ReviewQueueScreen onSelectReview={(rev) => { setSelectedReview(rev); setActiveTab("shap"); }} />}
        {activeTab === "shap" && <CaseInvestigationScreen review={selectedReview} onBack={() => setActiveTab("queue")} onResolved={(updated) => setSelectedReview(updated)} />}
        {activeTab === "simulator" && <SimulatorScreen />}
        {activeTab === "cost" && <CostRulesScreen />}
        {activeTab === "lists" && <RestrictionsScreen />}
        {activeTab === "gateways" && <GatewaysScreen />}
        {activeTab === "mlops" && <MlopsScreen />}
        {activeTab === "audit" && <AuditScreen />}
        {activeTab === "users" && <UsersScreen />}
      </main>
    </div>
  );
}
