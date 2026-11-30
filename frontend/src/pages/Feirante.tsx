import { useCallback, useEffect, useState } from "react";
import { api, brl, Subpedido } from "../api";
import { Selo } from "./Pedidos";

export function Feirante() {
  const [subs, setSubs] = useState<Subpedido[] | null>(null);
  const [erro, setErro] = useState("");
  const carregar = useCallback(() => api<Subpedido[]>("/feirante/subpedidos").then(setSubs).catch((e) => setErro(e.message)), []);
  useEffect(() => { carregar(); }, [carregar]);

  async function acao(fn: () => Promise<unknown>) {
    setErro("");
    try { await fn(); await carregar(); } catch (e) { setErro((e as Error).message); }
  }

  if (!subs) return erro ? <p className="erro">{erro}</p> : <p className="centro">Carregando…</p>;
  return (
    <>
      <h1 className="script">Minha banca</h1>
      <p className="centro">Pedidos pagos para separar. Marque o que faltou e depois confirme a separação.</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {subs.length === 0 && <p className="centro">Nenhum pedido no momento.</p>}
      {subs.map((s) => (
        <section key={s.id} className="card">
          <h3>Pedido #{s.pedido_id} · feira de {s.data_feira?.split("-").reverse().join("/")} <Selo s={s.status} /></h3>
          <ul className="sem-marcador">
            {s.itens.map((i) => (
              <li key={i.id} className={i.status === "em_falta" ? "riscado" : ""}>
                {i.quantidade}× {i.produto_nome} ({i.unidade})
                {s.status === "pendente" && (
                  <button className="mini" onClick={() => acao(() => api(`/subpedidos/${s.id}/itens/${i.id}`, { method: "PUT", body: { status: i.status === "ok" ? "em_falta" : "ok" } }))}>
                    {i.status === "ok" ? "Marcar em falta" : "Desfazer falta"}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p>Subtotal: <strong>{brl(s.subtotal ?? 0)}</strong> · Comissão da plataforma: {brl((s as unknown as { comissao: number }).comissao ?? 0)}</p>
          {s.status === "pendente" && <button className="btn" onClick={() => acao(() => api(`/subpedidos/${s.id}/separado`, { method: "PUT" }))}>MARCAR COMO SEPARADO</button>}
        </section>
      ))}
    </>
  );
}
