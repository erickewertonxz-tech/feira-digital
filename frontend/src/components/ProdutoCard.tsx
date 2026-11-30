import { brl, Produto } from "../api";
import { useAuth } from "../auth";
import { useSacola } from "../sacola";

export function ProdutoCard({ p, banca }: { p: Produto; banca?: string }) {
  const { usuario } = useAuth();
  const { adicionar, linhas } = useSacola();
  const podeComprar = !usuario || usuario.perfil === "cliente";
  const naSacola = linhas.find((l) => l.produto.id === p.id)?.quantidade ?? 0;
  return (
    <article className="produto">
      <h3>{p.nome}</h3>
      {banca && <p className="banca">{banca}</p>}
      <p className="preco">{brl(p.preco)} <small>/ {p.unidade}</small></p>
      <p className="pequeno">{p.estoque} em estoque</p>
      {podeComprar && (
        <button className="btn" disabled={naSacola >= p.estoque} onClick={() => adicionar(p)}>
          {naSacola ? `Adicionar mais (${naSacola} na sacola)` : "Adicionar à sacola"}
        </button>
      )}
    </article>
  );
}
