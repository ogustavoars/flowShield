import React, { useEffect, useState } from "react";
import { UserPlus, Users, Power } from "lucide-react";
import { apiFetch } from "../lib/api";

export const UsersScreen: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [perfilNome, setPerfilNome] = useState("ANALISTA");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [u, r] = await Promise.all([apiFetch("/v1/users"), apiFetch("/v1/users/roles")]);
    setUsers(u);
    setRoles(r);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    try {
      await apiFetch("/v1/users", { method: "POST", body: JSON.stringify({ nome, email, senha, perfil_nome: perfilNome }) });
      setNome(""); setEmail(""); setSenha("");
      setMsg("Usuário criado e registrado na trilha de auditoria.");
      load();
    } catch (err: any) { setMsg(err.message); }
  };

  const handleToggle = async (u: any) => {
    try {
      await apiFetch(`/v1/users/${u.id}`, { method: "PATCH", body: JSON.stringify({ ativo: !u.ativo }) });
      load();
    } catch (err: any) { setMsg(err.message); }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Gestão de Operadores & Perfis RBAC</h2>
        <p className="text-xs text-slate-400">Controle de acesso baseado em papéis (ADMIN, ANALISTA, AUDITOR) com rastreabilidade</p>
      </div>
      {msg && <div className="p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-emerald-300">{msg}</div>}
      <form onSubmit={handleCreate} className="bg-slate-900 border border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
        <input required placeholder="Nome completo" value={nome} onChange={(e) => setNome(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
        <input required type="email" placeholder="E-mail corporativo" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
        <input required type="password" minLength={8} placeholder="Senha (mín. 8 chars)" value={senha} onChange={(e) => setSenha(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white" />
        <select value={perfilNome} onChange={(e) => setPerfilNome(e.target.value)} className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-white">
          {(roles.length ? roles : [{ nome: "ANALISTA" }, { nome: "AUDITOR" }, { nome: "ADMIN" }]).map((r) => (
            <option key={r.nome} value={r.nome}>{r.nome}</option>
          ))}
        </select>
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg px-3 py-2 flex items-center justify-center gap-1.5">
          <UserPlus className="w-3.5 h-3.5" /> Criar Operador
        </button>
      </form>
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-3 px-4">Operador</th><th className="py-3 px-4">E-mail</th><th className="py-3 px-4">Perfil RBAC</th><th className="py-3 px-4">Status</th><th className="py-3 px-4 text-right">Acesso</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-medium text-white flex items-center gap-2"><Users className="w-3.5 h-3.5 text-slate-400" /> {u.nome}</td>
                <td className="py-3 px-4 text-slate-300">{u.email}</td>
                <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[11px]">{u.perfil}</span></td>
                <td className="py-3 px-4">{u.ativo ? <span className="text-emerald-400">Ativo</span> : <span className="text-rose-400">Suspenso</span>}</td>
                <td className="py-3 px-4 text-right">
                  <button onClick={() => handleToggle(u)} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center gap-1">
                    <Power className="w-3 h-3" /> {u.ativo ? "Desativar" : "Reativar"}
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
