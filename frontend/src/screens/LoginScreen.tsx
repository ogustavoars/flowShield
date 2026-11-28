import React, { useState } from "react";
import { ShieldAlert, Lock, Mail, ArrowRight, KeyRound } from "lucide-react";
import { apiFetch } from "../lib/api";

interface Props {
  onLoginSuccess: (token: string, user: any) => void;
}

export const LoginScreen: React.FC<Props> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState("admin@flowshield.io");
  const [senha, setSenha] = useState("FlowShield@2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, senha }),
      });
      localStorage.setItem("flowshield_token", res.access_token);
      localStorage.setItem("flowshield_user", JSON.stringify(res.user));
      onLoginSuccess(res.access_token, res.user);
    } catch (err: any) {
      setError(err.message || "Falha na autenticação.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">FlowShield Engine</h1>
            <p className="text-xs text-slate-400">Prevenção a Fraudes & Governança MLOps</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">E-mail Corporativo</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Senha de Acesso</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 transition"
          >
            {loading ? "Autenticando JWT..." : "Acessar Command Center"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-800">
          <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mb-2">
            <KeyRound className="w-3.5 h-3.5 text-emerald-400" /> Perfis RBAC Disponíveis no Ambiente:
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => { setEmail("admin@flowshield.io"); setSenha("FlowShield@2026"); }}
              className="text-left p-2 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300"
            >
              <span className="text-emerald-400 font-semibold block">ADMIN</span>
              admin@flowshield.io
            </button>
            <button
              type="button"
              onClick={() => { setEmail("analista@flowshield.io"); setSenha("FlowShield@2026"); }}
              className="text-left p-2 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300"
            >
              <span className="text-sky-400 font-semibold block">ANALISTA</span>
              analista@flowshield.io
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};