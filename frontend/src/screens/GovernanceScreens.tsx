import React, { useEffect, useState } from "react";
import { Sliders, ShieldBan, Key, Plus, Trash2, Copy } from "lucide-react";
import { apiFetch } from "../lib/api";

export const CostRulesScreen: React.FC = () => {
  const [rules, setRules] = useState<any[]>([]);
  const [dominio, setDominio] = useState("PAYSIM");
  const [fnMult, setFnMult] = useState(1.0);
  const [fpFixo, setFpFixo] = useState(15.0);
  const [revCusto, setRevCusto] = useState(4.5);
  const [thApp, setThApp] = useState(0.2);
  const [thRej, setThRej] = useState(0.8);
  const [msg, setMsg] = useState("");

  const load = async () => setRules(await apiFetch("/v1/governance/cost-rules"));
  useEffect(() => { load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    try {
      const res = await apiFetch("/v1/governance/cost-rules", {
        method: "POST",
        body: JSON.stringify({
          dominio,
          custo_fn_multiplicador: Number(fnMult),
          custo_fp_fixo: Number(fpFixo),
          custo_revisao_manual: Number(revCusto),
          threshold_aprovacao: Number(thApp),
          threshold_rejeicao: Number(thRej),
        }),
      });
      setMsg(`Regra ${res.dominio} v${res.versao} publicada com invalidação imediata no Redis!`);
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Matriz de Risco & Expected Value Framework</h2>
        <p className="text-xs text-slate-400">Calibração financeira dinâmica de custos de erro (FN, FP e Revisão) sem redeploy</p>
      </div>

      <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-emerald-400" /> Publicar Nova Versão de Parâmetros
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Domínio</label>
            <select value={dominio} onChange={(e) => setDominio(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white">
              <option value="PAYSIM">PAYSIM</option>
              <option value="IEEE_CIS">IEEE_CIS</option>
            </select>
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Mult. Custo FN</label>
            <input type="number" step="0.1" value={fnMult} onChange={(e) => setFnMult(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Custo FP Fixo (R$)</label>
            <input type="number" step="0.5" value={fpFixo} onChange={(e) => setFpFixo(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Custo Revisão (R$)</label>
            <input type="number" step="0.5" value={revCusto} onChange={(e) => setRevCusto(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Threshold Aprovação</label>
            <input type="number" step="0.01" value={thApp} onChange={(e) => setThApp(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Threshold Rejeição</label>
            <input type="number" step="0.01" value={thRej} onChange={(e) => setThRej(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
          </div>
        </div>
        {msg && <p className="text-xs text-emerald-400">{msg}</p>}
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-2 rounded-lg text-xs">
          Ativar Regra em Produção (&lt; 1s Redis)
        </button>
      </form>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-3 px-4">Domínio</th>
              <th className="py-3 px-4">Versão</th>
              <th className="py-3 px-4">Mult. FN</th>
              <th className="py-3 px-4">FP Fixo</th>
              <th className="py-3 px-4">Revisão</th>
              <th className="py-3 px-4">Zona Cinzenta (p)</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {rules.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4 font-semibold text-white">{r.dominio}</td>
                <td className="py-3 px-4 font-mono">v{r.versao}</td>
                <td className="py-3 px-4 font-mono">{r.custo_fn_multiplicador}x</td>
                <td className="py-3 px-4 font-mono">R$ {r.custo_fp_fixo}</td>
                <td className="py-3 px-4 font-mono">R$ {r.custo_revisao_manual}</td>
                <td className="py-3 px-4 font-mono">{r.threshold_aprovacao} → {r.threshold_rejeicao}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded text-[11px] ${r.ativa ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-800 text-slate-500"}`}>
                    {r.ativa ? "ATIVA" : "HISTÓRICO"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const RestrictionsScreen: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [tipoLista, setTipoLista] = useState("BLACKLIST");
  const [tipoEntidade, setTipoEntidade] = useState("CONTA_ORIGEM");
  const [valor, setValor] = useState("");
  const [motivo, setMotivo] = useState("");

  const load = async () => setItems(await apiFetch("/v1/governance/restrictions"));
  useEffect(() => { load(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/v1/governance/restrictions", {
      method: "POST",
      body: JSON.stringify({ tipo_lista: tipoLista, tipo_entidade: tipoEntidade, valor, motivo }),
    });
    setValor("");
    setMotivo("");
    load();
  };

  const handleDeactivate = async (id: string) => {
    await apiFetch(`/v1/governance/restrictions/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Listas de Restrição (Whitelist / Blacklist)</h2>
        <p className="text-xs text-slate-400">Bypass determinístico antes da inferência ML com sincronização instantânea no Redis</p>
      </div>

      <form onSubmit={handleAdd} className="bg-slate-900 border border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
        <select value={tipoLista} onChange={(e) => setTipoLista(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white">
          <option value="BLACKLIST">BLACKLIST</option>
          <option value="WHITELIST">WHITELIST</option>
        </select>
        <select value={tipoEntidade} onChange={(e) => setTipoEntidade(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white">
          <option value="CONTA_ORIGEM">CONTA_ORIGEM</option>
          <option value="CPF_HASH">CPF_HASH</option>
          <option value="CARTAO_BIN">CARTAO_BIN</option>
          <option value="IP">IP</option>
        </select>
        <input required placeholder="Identificador ou Hash..." value={valor} onChange={(e) => setValor(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
        <input required placeholder="Motivo regulatório/risco..." value={motivo} onChange={(e) => setMotivo(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg px-3 py-2 flex items-center justify-center gap-1">
          <Plus className="w-3.5 h-3.5" /> Adicionar Regra
        </button>
      </form>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-3 px-4">Lista</th>
              <th className="py-3 px-4">Entidade</th>
              <th className="py-3 px-4">Valor</th>
              <th className="py-3 px-4">Motivo</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {items.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded font-semibold ${r.tipo_lista === "BLACKLIST" ? "bg-rose-500/20 text-rose-300" : "bg-emerald-500/20 text-emerald-300"}`}>
                    {r.tipo_lista}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-300">{r.tipo_entidade}</td>
                <td className="py-3 px-4 font-mono text-white">{r.valor}</td>
                <td className="py-3 px-4 text-slate-400">{r.motivo}</td>
                <td className="py-3 px-4">{r.ativo ? <span className="text-emerald-400">Ativa</span> : <span className="text-slate-500">Inativa</span>}</td>
                <td className="py-3 px-4 text-right">
                  {r.ativo && (
                    <button onClick={() => handleDeactivate(r.id)} className="text-rose-400 hover:text-rose-300 inline-flex items-center gap-1">
                      <Trash2 className="w-3.5 h-3.5" /> Revogar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const GatewaysScreen: React.FC = () => {
  const [gateways, setGateways] = useState<any[]>([]);
  const [nome, setNome] = useState("");
  const [rps, setRps] = useState(500);
  const [burst, setBurst] = useState(1000);
  const [newKey, setNewKey] = useState("");

  const load = async () => setGateways(await apiFetch("/v1/governance/gateways"));
  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/v1/governance/gateways", {
      method: "POST",
      body: JSON.stringify({ nome, rate_limit_rps: Number(rps), burst_capacity: Number(burst) }),
    });
    setNewKey(res.api_key_once);
    setNome("");
    load();
  };

  const toggleActive = async (gw: any) => {
    await apiFetch(`/v1/governance/gateways/${gw.id}`, {
      method: "PATCH",
      body: JSON.stringify({ ativo: !gw.ativo }),
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Gateways Clientes & Rate Limiting (Token Bucket)</h2>
        <p className="text-xs text-slate-400">Provisionamento de X-API-Key SHA-256 e controle de vazão por integrador</p>
      </div>

      {newKey && (
        <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs flex items-center justify-between">
          <div>
            <p className="font-bold text-emerald-300">Chave Gerada (copie agora, não será exibida novamente):</p>
            <p className="font-mono text-white mt-1">{newKey}</p>
          </div>
          <button onClick={() => navigator.clipboard.writeText(newKey)} className="px-3 py-1.5 rounded bg-emerald-600 text-white flex items-center gap-1">
            <Copy className="w-3.5 h-3.5" /> Copiar
          </button>
        </div>
      )}

      <form onSubmit={handleCreate} className="bg-slate-900 border border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <input required placeholder="Nome do Gateway (ex: Checkout Pix)" value={nome} onChange={(e) => setNome(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
        <input type="number" placeholder="RPS" value={rps} onChange={(e) => setRps(Number(e.target.value))} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
        <input type="number" placeholder="Burst" value={burst} onChange={(e) => setBurst(Number(e.target.value))} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg px-3 py-2 flex items-center justify-center gap-1">
          <Key className="w-3.5 h-3.5" /> Emitir X-API-Key
        </button>
      </form>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-3 px-4">Gateway</th>
              <th className="py-3 px-4">Prefixo Key</th>
              <th className="py-3 px-4">Rate Limit</th>
              <th className="py-3 px-4">Burst</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Controle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {gateways.map((g) => (
              <tr key={g.id}>
                <td className="py-3 px-4 font-medium text-white">{g.nome}</td>
                <td className="py-3 px-4 font-mono text-slate-300">{g.api_key_prefix}...</td>
                <td className="py-3 px-4 font-mono">{g.rate_limit_rps} RPS</td>
                <td className="py-3 px-4 font-mono">{g.burst_capacity}</td>
                <td className="py-3 px-4">{g.ativo ? <span className="text-emerald-400">Ativo</span> : <span className="text-rose-400">Bloqueado</span>}</td>
                <td className="py-3 px-4 text-right">
                  <button onClick={() => toggleActive(g)} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200">
                    {g.ativo ? "Bloquear" : "Reativar"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};