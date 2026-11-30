import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth";
import { useSacola } from "../sacola";
import { slug, useCategorias } from "../lib/categorias";
import { IconeLupa, IconeMenu } from "./Icones";

export function Topo() {
  const { usuario, sair } = useAuth();
  const { qtd } = useSacola();
  const nav = useNavigate();
  const loc = useLocation();
  const [params] = useSearchParams();
  const categorias = useCategorias();
  const [menu, setMenu] = useState(false);
  const p = usuario?.perfil;
  const busca = loc.pathname === "/" ? params.get("q") ?? "" : "";

  useEffect(() => setMenu(false), [loc.pathname]);

  // A busca vive na URL (/?q=maçã): funciona em qualquer página e dá para compartilhar o link.
  const buscar = (v: string) => nav(v ? `/?q=${encodeURIComponent(v)}` : "/", { replace: loc.pathname === "/" });

  return (
    <header className="topo">
      <div className="topo-grade">
        <div className="pesquisa-area">
          <div className="pesquisa">
            <button type="button" className="icone-btn" aria-label="Abrir categorias" aria-expanded={menu} onClick={() => setMenu(!menu)}><IconeMenu /></button>
            <input aria-label="Pesquisar produtos" placeholder="Pesquisar" value={busca} onChange={(e) => buscar(e.target.value)} />
            <IconeLupa />
          </div>
          {menu && (
            <nav aria-label="Categorias" className="menu-categorias">
              {categorias.map((c) => <Link key={c.id} to={`/catalogo/${slug(c.nome)}`}>{c.nome}</Link>)}
              {categorias.length === 0 && <span className="pequeno">Sem categorias</span>}
            </nav>
          )}
        </div>

        <Link to="/" className="marca"><span className="marca-icone" aria-hidden="true">🥕</span>Feira em Casa</Link>

        <nav className="topo-acoes">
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
      </div>
    </header>
  );
}
