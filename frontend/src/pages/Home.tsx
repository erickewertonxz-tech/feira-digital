import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, DIAS, Produto } from "../api";
import { CapaCategoria } from "../components/CapaCategoria";
import { ProdutoCard } from "../components/ProdutoCard";
import { slug, useCategorias, useFeira } from "../lib/categorias";

export function Home() {
  const [params] = useSearchParams();
  const busca = (params.get("q") ?? "").trim();
  const categorias = useCategorias();
  const { feira, bancas } = useFeira();
  const [resultados, setResultados] = useState<Produto[]>([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  // Busca no servidor, com pequeno atraso enquanto a pessoa digita
  useEffect(() => {
    if (!busca) { setResultados([]); setErro(""); return; }
    setCarregando(true);
    const t = setTimeout(async () => {
      try { setResultados(await api<Produto[]>(`/produtos?${new URLSearchParams({ busca })}`)); setErro(""); }
      catch (e) { setErro((e as Error).message); }
      finally { setCarregando(false); }
    }, 250);
    return () => clearTimeout(t);
  }, [busca]);

  const nomeBanca = useMemo(() => new Map(bancas.map((b) => [b.id, b.nome])), [bancas]);
  const doFeira = resultados.filter((p) => !feira || nomeBanca.has(p.banca_id));

  return (
    <>
      {!busca && (
        <section className="hero">
          {feira && <span className="hero-selo">📍 {feira.nome} · {feira.local}</span>}
          <h1 className="hero-titulo">A feira inteira, na porta da sua casa.</h1>
          <p className="hero-texto">Escolha das bancas que você já conhece. A gente junta tudo e entrega fresquinho.</p>
          {feira && <p className="info-feira">🕒 {DIAS[feira.dia_semana]}-feira · pedidos até as {feira.horario_corte} do dia anterior</p>}
        </section>
      )}
      <h2 className="titulo-script grande">{busca ? "Resultados" : "Categorias"}</h2>
      {erro && <p className="erro" role="alert">{erro}</p>}

      {busca ? (
        carregando ? <p className="centro">Carregando…</p> : (
          <div className="grade-produtos">
            {doFeira.map((p) => <ProdutoCard key={p.id} p={p} banca={nomeBanca.get(p.banca_id)} />)}
            {doFeira.length === 0 && !erro && <p className="centro todo-a-linha">Nenhum produto encontrado.</p>}
          </div>
        )
      ) : (
        <div className="grade-categorias">
          {categorias.map((c, i) => (
            <Link key={c.id} to={`/catalogo/${slug(c.nome)}`} className="cartao-categoria">
              <CapaCategoria nome={c.nome} prioridade={i === 0} />
              <p>{c.nome.toLowerCase()}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
