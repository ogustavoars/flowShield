import React, { useEffect, useState } from "react";
import { RefreshCw, RotateCcw, UploadCloud, FileSpreadsheet, Shield } from "lucide-react";
import { apiFetch } from "../lib/api";

export const MlopsScreen: React.FC = () => {
  const [models, setModels] = useState<any>(null);
  const [drift, setDrift] = useState<any>(null);
  const [dominio, setDominio] = useState("PAYSIM");
  const [artifact, setArtifact] = useState("");
  const [label, setLabel] = useState("xgboost_paysim_v2");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [m, d] = await Promise.all([apiFetch("/v1/mlops/models"), apiFetch("/v1/observability/drift")]);
    setModels(m);
    setDrift(d);
    if (m?.available_artifacts?.length && !artifact) setArtifact(m.available_artifacts[0]);
  };

  useEffect(() => { load(); }, []);

  const handleSwap = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    try {
      const res = await apiFetch("/v1/mlops/models/hotswap", {
        method: "POST",
        body: JSON.stringify({ dominio, artifact_filename: artifact, versao_label: label }),
      });
      setMsg(`Hot-Swap atômico concluído: ${res.event.from_version} → ${res.event.to_version}`);
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleRollback = async (dom: string) => {
    setMsg("");
    try {
      const res = await apiFetch(`/v1/mlops/models/rollback?dominio=${dom}`, { method: "POST" });
      setMsg(`Rollback executado para ${res.event.to_version}`);
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">MLOps, Drift PSI & Hot-Swap Sem Downtime</h2>
        <p className="text-xs text-slate-400">Monitoramento de estabilidade de score, PR-AUC e troca atômica de artefatos XGBoost em RAM</p>
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Population Stability Index (PSI)</h3>
            <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${
              drift?.drift_status === "ESTAVEL" ? "bg-emerald-500/20 text-emerald-300" :
              drift?.drift_status === "ALERTA_MODERADO" ? "bg-amber-500/20 text-amber-300" : "bg-rose-500/20 text-rose-300"
            }`}>
              PSI: {drift?.psi_score ?? 0} ({drift?.drift_status})
            </span>
          </div>

          <div className="space-y-2.5">
            {(drift?.score_bins || []).map((b: any) => (
              <div key={b.range} className="text-xs">
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>Faixa Score {b.range}</span>
                  <span>Atual: <strong className="text-white">{b.actual_pct}%</strong> | Baseline: {b.baseline_pct}%</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-500" style={{ width: `${Math.min(100, b.actual_pct)}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">PR-AUC PaySim</span>
              <strong className="text-emerald-400 font-mono">{drift?.quality_metrics?.paysim_pr_auc_baseline}</strong>
            </div>
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">PR-AUC IEEE-CIS</span>
              <strong className="text-emerald-400 font-mono">{drift?.quality_metrics?.ieee_pr_auc_baseline}</strong>
            </div>
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Precisão Humana</span>
              <strong className="text-sky-400 font-mono">{((drift?.quality_metrics?.human_review_precision || 0) * 100).toFixed(1)}%</strong>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Motores Ativos & Hot-Swap Atômico</h3>
          <div className="space-y-2 text-xs">
            {["PAYSIM", "IEEE_CIS"].map((dom) => {
              const info = models?.active_models?.[dom] || {};
              return (
                <div key={dom} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-white">{dom}</span>
                    <span className="block font-mono text-emerald-400">{info.versao}</span>
                    <span className="text-[11px] text-slate-500">{info.path}</span>
                  </div>
                  <button
                    onClick={() => handleRollback(dom)}
                    className="px-3 py-1.5 rounded bg-slate-800 hover:bg-amber-600 text-slate-200 hover:text-white flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Rollback
                  </button>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSwap} className="space-y-3 pt-2 border-t border-slate-800 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <select value={dominio} onChange={(e) => setDominio(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white">
                <option value="PAYSIM">PAYSIM</option>
                <option value="IEEE_CIS">IEEE_CIS</option>
              </select>
              <select value={artifact} onChange={(e) => setArtifact(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white">
                {(models?.available_artifacts || []).map((f: string) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Tag da versão (ex: xgboost_paysim_v2)"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
            />
            <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2 rounded-lg flex items-center justify-center gap-1.5">
              <UploadCloud className="w-4 h-4" /> Executar Hot-Swap em RAM
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export const AuditScreen: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);

  const load = async () => {
    const res = await apiFetch("/v1/audit/logs?limit=40");
    setLogs(res.items || []);
    setTotal(res.total || 0);
  };

  useEffect(() => { load(); }, []);

  const handleExportCsv = async () => {
    const csvText = await apiFetch<string>("/v1/audit/export");
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "flowshield_audit_lgpd.csv";
    a.click();
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Trilha de Auditoria Imutável & Conformidade LGPD</h2>
          <p className="text-xs text-slate-400">Rastreabilidade completa de decisões, alterações de risco e exportação regulatória ({total} eventos)</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Atualizar
          </button>
          <button onClick={handleExportCsv} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Exportar CSV LGPD
          </button>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Ação</th>
                <th className="py-3 px-4">Entidade</th>
                <th className="py-3 px-4">ID Alvo</th>
                <th className="py-3 px-4">Payload Auditado</th>
                <th className="py-3 px-4">Data/Hora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 font-mono text-slate-500">{l.id}</td>
                  <td className="py-3 px-4 font-semibold text-emerald-400 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> {l.acao}
                  </td>
                  <td className="py-3 px-4 text-slate-300">{l.entidade_afetada}</td>
                  <td className="py-3 px-4 font-mono text-slate-400">{l.entidade_id}</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-300 max-w-md truncate">
                    {JSON.stringify(l.dados_novos || l.dados_anteriores || {})}
                  </td>
                  <td className="py-3 px-4 text-slate-400">{new Date(l.criado_em).toLocaleString("pt-BR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};