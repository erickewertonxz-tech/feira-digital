import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, Produto } from "../api";
import { ProdutoCard } from "../components/ProdutoCard";
import { slug, useCategorias, useFeira } from "../lib/categorias";

export function Catalogo() {
  const { categoria = "" } = useParams();
  const categorias = useCategorias();
  const { feira, bancas } = useFeira();
  const cat = categorias.find((c) => slug(c.nome) === categoria);
  const [produtos, setProdutos] = useState<Produto[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!cat) return;
    setProdutos(null);
    api<Produto[]>(`/produtos?${new URLSearchParams({ categoria: String(cat.id) })}`).then(setProdutos).catch((e) => setErro(e.message));
  }, [cat]);

  const nomeBanca = useMemo(() => new Map(bancas.map((b) => [b.id, b.nome])), [bancas]);
  if (categorias.length > 0 && !cat) return <p className="centro">Categoria não encontrada. <Link to="/">Ver categorias</Link></p>;
  const lista = (produtos ?? []).filter((p) => !feira || nomeBanca.has(p.banca_id));

  return (
    <>
      <p><Link to="/">← Categorias</Link></p>
      <h1 className="titulo-script grande">{cat?.nome ?? "…"}</h1>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {!produtos && !erro ? <p className="centro">Carregando…</p> : (
        <div className="grade-produtos">
          {lista.map((p) => <ProdutoCard key={p.id} p={p} banca={nomeBanca.get(p.banca_id)} />)}
          {lista.length === 0 && <p className="centro todo-a-linha">Nenhum produto nesta categoria.</p>}
        </div>
      )}
    </>
  );
}
