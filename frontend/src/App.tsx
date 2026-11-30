import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { ReactNode } from "react";
import { useAuth } from "./auth";
import { useSacola } from "./sacola";
import { Perfil } from "./api";
import { Home } from "./pages/Home";
import { Login, Cadastro } from "./pages/Acesso";
import { Sacola } from "./pages/Sacola";
import { Pedidos, PedidoDetalhe } from "./pages/Pedidos";
import { Feirante } from "./pages/Feirante";
import { Hub } from "./pages/Hub";
import { Entregador } from "./pages/Entregador";

function Protegida({ perfil, children }: { perfil: Perfil; children: ReactNode }) {
  const { usuario } = useAuth();
  if (!usuario) return <Navigate to="/entrar" replace />;
  if (usuario.perfil !== perfil) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function Topo() {
  const { usuario, sair } = useAuth();
  const { qtd } = useSacola();
  const nav = useNavigate();
  const p = usuario?.perfil;
  return (
    <header className="topo">
      <Link to="/" className="marca">Feira Digital Integrada <span aria-hidden>🛒</span></Link>
      <nav>
        {(!p || p === "cliente") && <Link to="/sacola" className="btn-link">Sacola ({qtd})</Link>}
        {p === "cliente" && <Link to="/pedidos" className="btn-link">Meus pedidos</Link>}
        {p === "feirante" && <Link to="/feirante" className="btn-link">Minha banca</Link>}
        {p === "hub" && <Link to="/hub" className="btn-link">Hub</Link>}
        {p === "entregador" && <Link to="/entregador" className="btn-link">Entregas</Link>}
        {usuario ? (
          <>
            <span className="quem">Olá, {usuario.nome.split(" ")[0]}</span>
            <button className="btn" onClick={() => { sair(); nav("/"); }}>SAIR</button>
          </>
        ) : (
          <>
            <Link to="/cadastro" className="btn">CADASTRE-SE</Link>
            <Link to="/entrar" className="btn">ENTRAR</Link>
          </>
        )}
      </nav>
    </header>
  );
}

export function App() {
  return (
    <>
      <Topo />
      <main className="conteudo">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/entrar" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/sacola" element={<Sacola />} />
          <Route path="/pedidos" element={<Protegida perfil="cliente"><Pedidos /></Protegida>} />
          <Route path="/pedidos/:id" element={<Protegida perfil="cliente"><PedidoDetalhe /></Protegida>} />
          <Route path="/feirante" element={<Protegida perfil="feirante"><Feirante /></Protegida>} />
          <Route path="/hub" element={<Protegida perfil="hub"><Hub /></Protegida>} />
          <Route path="/entregador" element={<Protegida perfil="entregador"><Entregador /></Protegida>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
