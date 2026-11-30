import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, sessao, Usuario } from "./api";

interface Ctx {
  usuario: Usuario | null;
  entrar(email: string, senha: string): Promise<Usuario>;
  cadastrar(d: { nome: string; email: string; senha: string; telefone?: string }): Promise<Usuario>;
  sair(): void;
}
const AuthCtx = createContext<Ctx>(null!);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(sessao.ler()?.usuario ?? null);

  useEffect(() => {
    const aoExpirar = () => setUsuario(null);
    window.addEventListener("feira:sessao-expirada", aoExpirar);
    return () => window.removeEventListener("feira:sessao-expirada", aoExpirar);
  }, []);

  async function entrar(email: string, senha: string) {
    const r = await api<{ token: string; usuario: Usuario }>("/auth/login", { method: "POST", body: { email, senha } });
    sessao.gravar(r);
    setUsuario(r.usuario);
    return r.usuario;
  }
  async function cadastrar(d: { nome: string; email: string; senha: string; telefone?: string }) {
    await api("/auth/cadastro", { method: "POST", body: d });
    return entrar(d.email, d.senha);
  }
  function sair() { sessao.limpar(); setUsuario(null); }

  return <AuthCtx.Provider value={{ usuario, entrar, cadastrar, sair }}>{children}</AuthCtx.Provider>;
}
