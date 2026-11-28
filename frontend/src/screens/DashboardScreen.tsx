import React, { useEffect, useState } from "react";
import { Activity, ShieldCheck, ShieldX, Clock, DollarSign, AlertTriangle, RefreshCw } from "lucide-react";
import { apiFetch } from "../lib/api";

export const DashboardScreen: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const [data, setData] = useState<any>(null);
  const [alerts, setAlerts] = useState<any>(null);
  const [hours, setHours] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [d, a] = await Promise.all([
        apiFetch(`/v1/observability/dashboard?hours=${hours}`),
        apiFetch("/v1/observability/alerts"),
      ]);
      setData(d);
      setAlerts(a);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [hours]);

  const k = data?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Dashboard Operacional em Tempo Real</h2>
          <p className="text-xs text-slate-400">Telemetria transacional, Expected Value Framework e SLA de inferência</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200"
          >
            <option value={0}>Todo o histórico</option><option value={1}>Última 1 hora</option>
            <option value={24}>Últimas 24 horas</option>
            <option value={168}>Últimos 7 dias</option>
          </select>
          <button
            onClick={load}
            className="bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Atualizar
          </button>
        </div>
      </div>

      {alerts?.active_alerts?.length > 0 && (
        <div className="bg-rose-950/50 border border-rose-500/40 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-rose-300">{alerts.active_alerts[0].titulo}</p>
            <p className="text-rose-200/80 mt-0.5">{alerts.active_alerts[0].descricao}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Transações Avaliadas</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-white">{(k.total_transacoes || 0).toLocaleString("pt-BR")}</p>
          <p className="text-[11px] text-slate-400 mt-1">Latência média: <span className="text-emerald-400 font-medium">{k.avg_latency_ms || 0} ms</span></p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Perda Financeira Evitada</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            R$ {(k.perda_evitada_brl || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Volume total: R$ {(k.volume_total_brl || 0).toLocaleString("pt-BR")}</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Taxa de Bloqueio (REJECTED)</span>
            <ShieldX className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-bold text-rose-400">{k.rejection_rate || 0}%</p>
          <p className="text-[11px] text-slate-400 mt-1">{(k.rejected || 0).toLocaleString("pt-BR")} transações bloqueadas</p>
        </div>

        <div
          onClick={() => onNavigate("queue")}
          className="bg-slate-900 hover:border-amber-500/50 cursor-pointer border border-slate-800 rounded-xl p-4 transition"
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Fila de Revisão Manual</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400">{(k.fila_revisao_pendente || 0).toLocaleString("pt-BR")}</p>
          <p className="text-[11px] text-amber-300/80 mt-1">Clique para capturar próximo caso →</p>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" /> Distribuição de Decisões do Motor Expected Value
        </h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-emerald-400 font-medium">APPROVED ({k.approved || 0})</span>
              <span className="text-slate-300">{k.approval_rate || 0}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${k.approval_rate || 0}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-amber-400 font-medium">ANALYSIS — Zona Cinzenta ({k.analysis || 0})</span>
              <span className="text-slate-300">{k.analysis_rate || 0}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-amber-500" style={{ width: `${k.analysis_rate || 0}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-rose-400 font-medium">REJECTED ({k.rejected || 0})</span>
              <span className="text-slate-300">{k.rejection_rate || 0}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-rose-500" style={{ width: `${k.rejection_rate || 0}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};