import React, { useEffect, useState } from "react";
import { Play, Eye, Filter, RefreshCw } from "lucide-react";
import { apiFetch } from "../lib/api";

interface Props {
  onSelectReview: (reviewObj: any) => void;
}

export const ReviewQueueScreen: React.FC<Props> = ({ onSelectReview }) => {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("PENDENTE");
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [msg, setMsg] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/v1/reviews?status=${status}&limit=25`);
      setItems(res.items || []);
      setTotal(res.total || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [status]);

  const handleClaimNext = async () => {
    setClaiming(true);
    setMsg("");
    try {
      const res = await apiFetch("/v1/reviews/claim-next", { method: "POST" });
      if (res.item) {
        onSelectReview(res.item);
      } else {
        setMsg(res.message || "Fila vazia.");
      }
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setClaiming(false);
    }
  };

  const handleInspect = async (reviewId: string) => {
    const detail = await apiFetch(`/v1/reviews/${reviewId}`);
    onSelectReview(detail);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Fila de Revisão Manual (Zona Cinzenta)</h2>
          <p className="text-xs text-slate-400">Alocação concorrente sem colisão via PostgreSQL SELECT FOR UPDATE SKIP LOCKED</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleClaimNext}
            disabled={claiming}
            className="bg-amber-600 hover:bg-amber-500 text-white font-medium px-4 py-2 rounded-lg text-xs flex items-center gap-2"
          >
            <Play className="w-3.5 h-3.5" />
            {claiming ? "Alocando..." : "Capturar Próximo Caso (SKIP LOCKED)"}
          </button>
        </div>
      </div>

      {msg && <div className="p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-amber-300">{msg}</div>}

      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-3">
        <div className="flex items-center gap-2 text-xs">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          {["PENDENTE", "EM_ANALISE", "CONCLUIDA", "ALL"].map((st) => (
            <button
              key={st}
              onClick={() => setStatus(st)}
              className={`px-3 py-1 rounded-md transition ${
                status === st ? "bg-emerald-600 text-white font-medium" : "text-slate-400 hover:bg-slate-800"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span>Total: <strong className="text-white">{total}</strong></span>
          <button onClick={load} className="p-1.5 hover:bg-slate-800 rounded">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">ID Transação</th>
                <th className="py-3 px-4">Domínio</th>
                <th className="py-3 px-4">Valor</th>
                <th className="py-3 px-4">Fraud Score</th>
                <th className="py-3 px-4">EL (Approve / Reject / Rev)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {items.map((r) => (
                <tr key={r.review_id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-slate-200">{r.transacao.external_tx_id}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">{r.transacao.dominio}</span>
                  </td>
                  <td className="py-3 px-4 font-medium text-white">R$ {r.transacao.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
                  <td className="py-3 px-4 font-mono text-amber-400">{(r.transacao.fraud_score * 100).toFixed(2)}%</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                    {r.transacao.expected_loss.approve.toFixed(2)} / {r.transacao.expected_loss.reject.toFixed(2)} / {r.transacao.expected_loss.analysis.toFixed(2)}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                      r.status === "PENDENTE" ? "bg-amber-500/15 text-amber-300" :
                      r.status === "EM_ANALISE" ? "bg-sky-500/15 text-sky-300" : "bg-emerald-500/15 text-emerald-300"
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleInspect(r.review_id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white transition"
                    >
                      <Eye className="w-3.5 h-3.5" /> Inspecionar SHAP
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">Nenhum caso encontrado para o filtro atual.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};