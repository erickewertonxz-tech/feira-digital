import { useCallback, useEffect, useState } from "react";
import { api, Subpedido } from "../api";
import { Selo } from "./Pedidos";

interface PedidoHub {
  id: number; status: string; data_feira: string; cliente_nome: string; cliente_telefone: string | null;
  rua: string; numero: string; bairro: string; cidade: string; subpedidos: Subpedido[];
}
interface Entregador { id: number; nome: string; entregas_em_andamento: number }

export function Hub() {
  const [fila, setFila] = useState<PedidoHub[] | null>(null);
  const [entregadores, setEntregadores] = useState<Entregador[]>([]);
  const [escolha, setEscolha] = useState<Record<number, string>>({});
  const [erro, setErro] = useState("");
  const carregar = useCallback(async () => {
    try {
      const [f, e] = await Promise.all([api<PedidoHub[]>("/hub/pedidos"), api<Entregador[]>("/hub/entregadores")]);
      setFila(f); setEntregadores(e);
    } catch (e) { setErro((e as Error).message); }
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  async function acao(fn: () => Promise<unknown>) {
    setErro("");
    try { await fn(); await carregar(); } catch (e) { setErro((e as Error).message); }
  }

  if (!fila) return erro ? <p className="erro">{erro}</p> : <p className="centro">Carregando…</p>;
  return (
    <>
      <h1 className="script">Hub</h1>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {fila.length === 0 && <p className="centro">Nenhum pedido na fila.</p>}
      {fila.map((p) => (
        <section key={p.id} className="card">
          <h3>Pedido #{p.id} <Selo s={p.status} /></h3>
          <p>{p.cliente_nome} {p.cliente_telefone && `· ${p.cliente_telefone}`}<br />{p.rua}, {p.numero} — {p.bairro}, {p.cidade} · feira de {p.data_feira.split("-").reverse().join("/")}</p>
          {p.subpedidos.map((s) => (
            <div key={s.id} className="subpedido">
              <strong>{s.banca_nome}</strong> <Selo s={s.status} />
              <ul className="sem-marcador">
                {s.itens.map((i) => <li key={i.id} className={i.status === "em_falta" ? "riscado" : ""}>{i.quantidade}× {i.produto_nome}{i.status === "em_falta" && " (em falta)"}</li>)}
              </ul>
              {p.status === "em_separacao" && s.status === "separado" && (
                <button className="btn" onClick={() => acao(() => api(`/hub/subpedidos/${s.id}/recebido`, { method: "PUT" }))}>CONFIRMAR RECEBIMENTO</button>
              )}
              {p.status === "em_separacao" && s.status === "pendente" && <small>Aguardando o feirante separar</small>}
            </div>
          ))}
          {p.status === "no_hub" && <button className="btn" onClick={() => acao(() => api(`/hub/pedidos/${p.id}/embalado`, { method: "PUT" }))}>MARCAR EMBALADO</button>}
          {p.status === "embalado" && (
            <div className="acoes">
              <select aria-label="Entregador" value={escolha[p.id] ?? ""} onChange={(e) => setEscolha({ ...escolha, [p.id]: e.target.value })}>
                <option value="">Escolha o entregador</option>
                {entregadores.map((e) => <option key={e.id} value={e.id}>{e.nome} ({e.entregas_em_andamento} em andamento)</option>)}
              </select>
              <button className="btn" disabled={!escolha[p.id]} onClick={() => acao(() => api(`/hub/pedidos/${p.id}/entregador`, { method: "PUT", body: { entregador_id: Number(escolha[p.id]) } }))}>ENVIAR PARA ENTREGA</button>
            </div>
          )}
        </section>
      ))}
    </>
  );
}
