import { Navigate, Route, Routes } from "react-router-dom";
import { ReactNode } from "react";
import { useAuth } from "./auth";
import { Perfil } from "./api";
import { Topo } from "./components/Topo";
import { Home } from "./pages/Home";
import { Catalogo } from "./pages/Catalogo";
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

export function App() {
  return (
    <>
      <Topo />
      <main className="conteudo">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo/:categoria" element={<Catalogo />} />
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
