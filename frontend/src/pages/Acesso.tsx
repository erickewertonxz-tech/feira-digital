import { FormEvent, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth";
import { HOME_DO_PERFIL, Usuario } from "../api";

function useDestino() {
  const nav = useNavigate();
  const loc = useLocation() as { state?: { de?: string } };
  return (u: Usuario) => nav(u.perfil === "cliente" && loc.state?.de ? loc.state.de : HOME_DO_PERFIL[u.perfil], { replace: true });
}

export function Login() {
  const { entrar } = useAuth();
  const ir = useDestino();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(""); setEnviando(true);
    try { ir(await entrar(email, senha)); } catch (err) { setErro((err as Error).message); setEnviando(false); }
  }
  return (
    <form className="form" onSubmit={enviar}>
      <h1 className="script">Entrar</h1>
      <label>E-mail<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
      <label>Senha<input type="password" required value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" /></label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button className="btn" disabled={enviando}>{enviando ? "Entrando…" : "ENTRAR"}</button>
      <p>Não tem conta? <Link to="/cadastro">Cadastre-se</Link></p>
    </form>
  );
}

export function Cadastro() {
  const { cadastrar } = useAuth();
  const ir = useDestino();
  const [d, setD] = useState({ nome: "", email: "", telefone: "", senha: "" });
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const set = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement>) => setD({ ...d, [k]: e.target.value });

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(""); setEnviando(true);
    try { ir(await cadastrar({ ...d, telefone: d.telefone || undefined })); } catch (err) { setErro((err as Error).message); setEnviando(false); }
  }
  return (
    <form className="form" onSubmit={enviar}>
      <h1 className="script">Cadastre-se</h1>
      <label>Nome<input required value={d.nome} onChange={set("nome")} autoComplete="name" /></label>
      <label>E-mail<input type="email" required value={d.email} onChange={set("email")} autoComplete="email" /></label>
      <label>Telefone<input value={d.telefone} onChange={set("telefone")} autoComplete="tel" /></label>
      <label>Senha (mín. 6 caracteres)<input type="password" required minLength={6} value={d.senha} onChange={set("senha")} autoComplete="new-password" /></label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button className="btn" disabled={enviando}>{enviando ? "Criando…" : "CRIAR CONTA"}</button>
      <p>Já tem conta? <Link to="/entrar">Entrar</Link></p>
    </form>
  );
}
