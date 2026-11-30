import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, brl, Pedido, PedidoResumo, ROTULO_STATUS } from "../api";

export const Selo = ({ s }: { s: string }) => <span className={`selo selo-${s}`}>{ROTULO_STATUS[s] ?? s}</span>;

export function Pedidos() {
  const [lista, setLista] = useState<PedidoResumo[] | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => { api<PedidoResumo[]>("/pedidos").then(setLista).catch((e) => setErro(e.message)); }, []);
  if (erro) return <p className="erro">{erro}</p>;
  if (!lista) return <p className="centro">Carregando…</p>;
  return (
    <>
      <h1 className="script">Meus pedidos</h1>
      {lista.length === 0 && <p className="centro">Você ainda não fez pedidos. <Link to="/">Ver produtos</Link></p>}
      <div className="lista">
        {lista.map((p) => (
          <Link key={p.id} to={`/pedidos/${p.id}`} className="card linha">
            <strong>Pedido #{p.id}</strong><span>Feira de {p.data_feira.split("-").reverse().join("/")}</span><Selo s={p.status} /><strong>{brl(p.total)}</strong>
          </Link>
        ))}
      </div>
    </>
  );
}

export function PedidoDetalhe() {
  const { id } = useParams();
  const [p, setP] = useState<Pedido | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const carregar = useCallback(() => api<Pedido>(`/pedidos/${id}`).then(setP).catch((e) => setErro(e.message)), [id]);
  useEffect(() => { carregar(); }, [carregar]);

  async function acao(fn: () => Promise<unknown>) {
    setErro(""); setOcupado(true);
    try { await fn(); await carregar(); } catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  }

  if (!p) return erro ? <p className="erro">{erro}</p> : <p className="centro">Carregando…</p>;
  const podeCancelar = p.status === "aguardando_pagamento" || p.status === "em_separacao";
  return (
    <>
      <p><Link to="/pedidos">← Meus pedidos</Link></p>
      <h1 className="script">Pedido #{p.id}</h1>
      <p>Status: <Selo s={p.status} /> · Feira de {p.data_feira.split("-").reverse().join("/")}</p>
      {p.subpedidos.map((s) => (
        <section key={s.id} className="card">
          <h3>{s.banca_nome} <Selo s={s.status} /></h3>
          <ul>
            {s.itens.map((i) => (
              <li key={i.id} className={i.status === "em_falta" ? "riscado" : ""}>
                {i.quantidade}× {i.produto_nome} — {brl((i.preco_unitario ?? 0) * i.quantidade)}
                {i.status === "em_falta" && " (em falta)"}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="direita">Entrega: {brl(p.taxa_entrega)} · <strong>Total: {brl(p.total)}</strong></p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="acoes">
        {p.status === "aguardando_pagamento" && (
          <button className="btn" disabled={ocupado} onClick={() => acao(() => api(`/pedidos/${p.id}/pagamento`, { method: "POST", body: { metodo: "pix" } }))}>PAGAR (PIX simulado)</button>
        )}
        {podeCancelar && (
          <button className="btn perigo" disabled={ocupado} onClick={() => confirm("Cancelar este pedido?") && acao(() => api(`/pedidos/${p.id}/cancelar`, { method: "POST" }))}>CANCELAR PEDIDO</button>
        )}
        <button className="btn" onClick={carregar}>Atualizar</button>
      </div>
    </>
  );
}
