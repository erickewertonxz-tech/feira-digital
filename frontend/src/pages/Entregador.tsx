import { useCallback, useEffect, useState } from "react";
import { api, brl } from "../api";
import { Selo } from "./Pedidos";

interface Entrega {
  id: number; pedido_id: number; status: string; total: number; cliente_nome: string; cliente_telefone: string | null;
  rua: string; numero: string; bairro: string; cidade: string; complemento: string | null;
}

export function Entregador() {
  const [lista, setLista] = useState<Entrega[] | null>(null);
  const [erro, setErro] = useState("");
  const carregar = useCallback(() => api<Entrega[]>("/entregador/entregas").then(setLista).catch((e) => setErro(e.message)), []);
  useEffect(() => { carregar(); }, [carregar]);

  async function entregar(id: number) {
    setErro("");
    try { await api(`/entregador/entregas/${id}/entregue`, { method: "PUT" }); await carregar(); } catch (e) { setErro((e as Error).message); }
  }

  if (!lista) return erro ? <p className="erro">{erro}</p> : <p className="centro">Carregando…</p>;
  return (
    <>
      <h1 className="script">Minhas entregas</h1>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {lista.length === 0 && <p className="centro">Nenhuma entrega atribuída.</p>}
      {lista.map((e) => (
        <section key={e.id} className="card">
          <h3>Pedido #{e.pedido_id} <Selo s={e.status === "em_entrega" ? "em_entrega" : "entregue"} /></h3>
          <p>{e.cliente_nome} {e.cliente_telefone && `· ${e.cliente_telefone}`}<br />
            {e.rua}, {e.numero}{e.complemento && ` (${e.complemento})`} — {e.bairro}, {e.cidade}<br />Total: {brl(e.total)}</p>
          {e.status === "em_entrega" && <button className="btn" onClick={() => entregar(e.id)}>CONFIRMAR ENTREGA</button>}
        </section>
      ))}
    </>
  );
}
