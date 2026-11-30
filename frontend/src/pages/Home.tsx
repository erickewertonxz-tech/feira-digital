import { useEffect, useMemo, useState } from "react";
import { api, brl, Banca, Categoria, DIAS, Feira, Produto } from "../api";
import { useSacola } from "../sacola";
import { useAuth } from "../auth";

export function Home() {
  const [feira, setFeira] = useState<Feira | null>(null);
  const [bancas, setBancas] = useState<Banca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const { adicionar, linhas } = useSacola();
  const { usuario } = useAuth();
  const podeComprar = !usuario || usuario.perfil === "cliente";

  useEffect(() => {
    (async () => {
      try {
        const [feiras, cats] = await Promise.all([api<Feira[]>("/feiras"), api<Categoria[]>("/categorias")]);
        setCategorias(cats);
        if (feiras[0]) {
          setFeira(feiras[0]);
          setBancas(await api<Banca[]>(`/feiras/${feiras[0].id}/bancas`));
        }
      } catch (e) { setErro((e as Error).message); }
    })();
  }, []);

  // Busca/filtro no servidor (com pequeno atraso ao digitar)
  useEffect(() => {
    const t = setTimeout(async () => {
      const q = new URLSearchParams();
      if (busca.trim()) q.set("busca", busca.trim());
      if (categoria) q.set("categoria", categoria);
      try { setProdutos(await api<Produto[]>(`/produtos?${q}`)); setErro(""); }
      catch (e) { setErro((e as Error).message); }
      finally { setCarregando(false); }
    }, 250);
    return () => clearTimeout(t);
  }, [busca, categoria]);

  const nomeBanca = useMemo(() => new Map(bancas.map((b) => [b.id, b.nome])), [bancas]);
  const doFeira = produtos.filter((p) => !feira || bancas.some((b) => b.id === p.banca_id));
  const naSacola = (id: number) => linhas.find((l) => l.produto.id === id)?.quantidade ?? 0;

  return (
    <>
      <h1 className="script grande">Bem-vindo(a)</h1>
      {feira && (
        <p className="centro">
          {feira.nome} · {DIAS[feira.dia_semana]}-feira · pedidos até as {feira.horario_corte} do dia anterior
        </p>
      )}
      <div className="filtros">
        <input aria-label="Pesquisar produtos" placeholder="Pesquisar produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {carregando ? <p className="centro">Carregando…</p> : doFeira.length === 0 ? (
        <p className="centro">Nenhum produto encontrado.</p>
      ) : (
        <div className="grade">
          {doFeira.map((p) => (
            <article key={p.id} className="card">
              <h3>{p.nome}</h3>
              <p className="banca">{nomeBanca.get(p.banca_id)}</p>
              <p className="preco">{brl(p.preco)} <small>/ {p.unidade}</small></p>
              <p className="pequeno">{p.estoque} em estoque</p>
              {podeComprar && (
                <button className="btn" disabled={naSacola(p.id) >= p.estoque} onClick={() => adicionar(p)}>
                  {naSacola(p.id) ? `Adicionar mais (${naSacola(p.id)} na sacola)` : "Adicionar à sacola"}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
