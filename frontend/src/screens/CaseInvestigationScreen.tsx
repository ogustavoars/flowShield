import React, { useState } from "react";
import { ArrowLeft, Cpu, CheckCircle2, XCircle, ShieldAlert } from "lucide-react";
import { apiFetch } from "../lib/api";

interface Props {
  review: any;
  onBack: () => void;
  onResolved: (updated: any) => void;
}

export const CaseInvestigationScreen: React.FC<Props> = ({ review, onBack, onResolved }) => {
  const [decisaoFinal, setDecisaoFinal] = useState<"APPROVED" | "REJECTED">("REJECTED");
  const [fraudeConfirmada, setFraudeConfirmada] = useState(true);
  const [justificativa, setJustificativa] = useState("");
  const [adicionarLista, setAdicionarLista] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!review) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-400 mb-3">Nenhum caso selecionado para perícia TreeSHAP.</p>
        <button onClick={onBack} className="px-4 py-2 rounded-lg bg-emerald-600 text-xs font-medium text-white">
          Ir para Fila de Revisão
        </button>
      </div>
    );
  }

  const tx = review.transacao;
  const shap = tx.shap_valores || { top_features: [], base_value: 0, computation_ms: 0 };
  const maxAbs = Math.max(...(shap.top_features || []).map((f: any) => Math.abs(f.shap_value)), 0.0001);

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const updated = await apiFetch(`/v1/reviews/${review.review_id}/resolve`, {
        method: "POST",
        body: JSON.stringify({
          decisao_final: decisaoFinal,
          fraude_confirmada: fraudeConfirmada,
          justificativa,
          adicionar_lista: adicionarLista || null,
        }),
      });
      onResolved(updated);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white">
          <ArrowLeft className="w-4 h-4" /> Voltar para Fila
        </button>
        <span className="text-xs font-mono text-slate-400">Review ID: {review.review_id}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" /> Explicabilidade Local TreeSHAP (Top 10 Features)
              </h3>
              <p className="text-xs text-slate-400">
                Tempo de cálculo: <strong className="text-emerald-400">{shap.computation_ms} ms</strong> | Base Value: <span className="font-mono">{shap.base_value}</span>
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-slate-400 block">Probabilidade de Fraude</span>
              <span className="text-xl font-bold font-mono text-amber-400">{(tx.fraud_score * 100).toFixed(2)}%</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            {(shap.top_features || []).map((f: any) => {
              const isPositive = f.shap_value >= 0;
              const widthPct = Math.min(100, Math.round((Math.abs(f.shap_value) / maxAbs) * 100));
              return (
                <div key={f.feature} className="bg-slate-950/80 border border-slate-800/80 rounded-lg p-2.5">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-mono font-semibold text-slate-200">
                      {f.feature} <span className="text-slate-500 font-normal">= {f.value ?? "NULL"}</span>
                    </span>
                    <span className={`font-mono font-semibold ${isPositive ? "text-rose-400" : "text-emerald-400"}`}>
                      {isPositive ? "+" : ""}{f.shap_value.toFixed(4)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${isPositive ? "bg-rose-500" : "bg-emerald-500"}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <h4 className="text-xs font-semibold text-slate-400 mb-2">Payload Transacional Auditado</h4>
            <pre className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-[11px] font-mono text-slate-300 overflow-x-auto">
              {JSON.stringify(tx.payload_resumo, null, 2)}
            </pre>
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Matriz Expected Loss (R$)</h3>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">EL Approve</span>
                <strong className="text-emerald-400 font-mono">R$ {tx.expected_loss.approve.toFixed(2)}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">EL Reject</span>
                <strong className="text-rose-400 font-mono">R$ {tx.expected_loss.reject.toFixed(2)}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/40">
                <span className="text-amber-300 block text-[10px]">EL Analysis</span>
                <strong className="text-amber-400 font-mono">R$ {tx.expected_loss.analysis.toFixed(2)}</strong>
              </div>
            </div>
            <div className="text-xs text-slate-400 pt-1 space-y-1">
              <p>Valor Transação: <strong className="text-white">R$ {tx.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong></p>
              <p>Entidade Origem: <span className="font-mono text-slate-200">{tx.entidade_origem_mascarada || "N/A"}</span></p>
              <p>Modelo Ativo: <span className="font-mono text-slate-300">{tx.modelo_versao}</span></p>
            </div>
          </div>

          <form onSubmit={handleResolve} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" /> Parecer do Analista
            </h3>

            {review.status === "CONCLUIDA" ? (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 space-y-1">
                <p><strong>Revisão Concluída:</strong> {review.decisao_final}</p>
                <p><strong>Fraude Confirmada:</strong> {review.fraude_confirmada ? "Sim" : "Não"}</p>
                <p><strong>Parecer:</strong> {review.justificativa}</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => { setDecisaoFinal("APPROVED"); setFraudeConfirmada(false); }}
                    className={`p-2.5 rounded-lg border flex items-center justify-center gap-1.5 font-medium ${
                      decisaoFinal === "APPROVED" ? "bg-emerald-600 border-emerald-500 text-white" : "bg-slate-950 border-slate-800 text-slate-400"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" /> Aprovar
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDecisaoFinal("REJECTED"); setFraudeConfirmada(true); }}
                    className={`p-2.5 rounded-lg border flex items-center justify-center gap-1.5 font-medium ${
                      decisaoFinal === "REJECTED" ? "bg-rose-600 border-rose-500 text-white" : "bg-slate-950 border-slate-800 text-slate-400"
                    }`}
                  >
                    <XCircle className="w-4 h-4" /> Rejeitar
                  </button>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Ação Preventiva Automática (Opcional)</label>
                  <select
                    value={adicionarLista}
                    onChange={(e) => setAdicionarLista(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="">Não alterar listas de restrição</option>
                    <option value="BLACKLIST">Adicionar Hash à BLACKLIST</option>
                    <option value="WHITELIST">Adicionar Hash à WHITELIST</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Justificativa Técnica (mín. 5 caracteres)</label>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    value={justificativa}
                    onChange={(e) => setJustificativa(e.target.value)}
                    placeholder="Descreva os indícios SHAP e comportamento observado..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {error && <p className="text-xs text-rose-400">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 rounded-lg text-xs"
                >
                  {submitting ? "Registrando Parecer..." : "Concluir Revisão & Gravar Auditoria"}
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};