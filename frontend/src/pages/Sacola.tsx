import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, brl, Endereco, Feira, Pedido } from "../api";
import { useAuth } from "../auth";
import { useSacola } from "../sacola";

export function Sacola() {
  const { usuario } = useAuth();
  const { linhas, total, alterar, limpar } = useSacola();
  const nav = useNavigate();
  const [enderecos, setEnderecos] = useState<Endereco[]>([]);
  const [enderecoId, setEnderecoId] = useState("");
  const [metodo, setMetodo] = useState("pix");
  const [novo, setNovo] = useState({ rua: "", numero: "", bairro: "", cidade: "", complemento: "" });
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const ehCliente = usuario?.perfil === "cliente";

  useEffect(() => {
    if (!ehCliente) return;
    api<Endereco[]>("/enderecos").then((es) => { setEnderecos(es); if (es[0]) setEnderecoId(String(es[0].id)); }).catch((e) => setErro(e.message));
  }, [ehCliente]);

  async function salvarEndereco(e: FormEvent) {
    e.preventDefault();
    setErro("");
    try {
      const criado = await api<Endereco>("/enderecos", { method: "POST", body: { ...novo, complemento: novo.complemento || undefined } });
      setEnderecos((es) => [...es, criado]);
      setEnderecoId(String(criado.id));
      setNovo({ rua: "", numero: "", bairro: "", cidade: "", complemento: "" });
    } catch (err) { setErro((err as Error).message); }
  }

  async function finalizar() {
    setErro(""); setEnviando(true);
    let pedidoId: number | null = null;
    try {
      const feiras = await api<Feira[]>("/feiras");
      const pedido = await api<Pedido>("/pedidos", {
        method: "POST",
        body: { endereco_id: Number(enderecoId), feira_id: feiras[0].id, itens: linhas.map((l) => ({ produto_id: l.produto.id, quantidade: l.quantidade })) },
      });
      pedidoId = pedido.id;
      limpar(); // o pedido já existe no servidor (estoque reservado)
      await api(`/pedidos/${pedido.id}/pagamento`, { method: "POST", body: { metodo } });
      nav(`/pedidos/${pedido.id}`);
    } catch (err) {
      // pedido criado mas pagamento falhou: o cliente pode pagar ou cancelar na tela do pedido
      if (pedidoId) nav(`/pedidos/${pedidoId}`);
      else { setErro((err as Error).message); setEnviando(false); }
    }
  }

  if (linhas.length === 0) return <p className="centro">Sua sacola está vazia. <Link to="/">Ver produtos</Link></p>;

  return (
    <>
      <h1 className="script">Sua sacola</h1>
      <table className="tabela">
        <thead><tr><th>Produto</th><th>Qtd</th><th>Subtotal</th></tr></thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.produto.id}>
              <td>{l.produto.nome}<br /><small>{brl(l.produto.preco)} / {l.produto.unidade}</small></td>
              <td>
                <button className="mini" aria-label="Diminuir" onClick={() => alterar(l.produto.id, l.quantidade - 1)}>−</button>
                {" "}{l.quantidade}{" "}
                <button className="mini" aria-label="Aumentar" disabled={l.quantidade >= l.produto.estoque} onClick={() => alterar(l.produto.id, l.quantidade + 1)}>+</button>
              </td>
              <td>{brl(l.produto.preco * l.quantidade)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="direita">Itens: <strong>{brl(total)}</strong> <small>(a taxa de entrega é somada ao finalizar)</small></p>

      {!usuario && <p className="centro"><Link to="/entrar" state={{ de: "/sacola" }} className="btn">Entre para finalizar</Link></p>}
      {usuario && !ehCliente && <p className="erro">Apenas clientes podem fazer pedidos.</p>}
      {ehCliente && (
        <section className="form largo">
          <h2>Entrega</h2>
          {enderecos.length > 0 && (
            <label>Endereço
              <select value={enderecoId} onChange={(e) => setEnderecoId(e.target.value)}>
                {enderecos.map((a) => <option key={a.id} value={a.id}>{a.rua}, {a.numero} — {a.bairro}, {a.cidade}</option>)}
              </select>
            </label>
          )}
          <details open={enderecos.length === 0}>
            <summary>Cadastrar novo endereço</summary>
            <form onSubmit={salvarEndereco} className="form-interno">
              {(["rua", "numero", "bairro", "cidade", "complemento"] as const).map((k) => (
                <label key={k}>{k[0].toUpperCase() + k.slice(1)}
                  <input required={k !== "complemento"} value={novo[k]} onChange={(e) => setNovo({ ...novo, [k]: e.target.value })} />
                </label>
              ))}
              <button className="btn">Salvar endereço</button>
            </form>
          </details>
          <label>Forma de pagamento (simulado)
            <select value={metodo} onChange={(e) => setMetodo(e.target.value)}>
              <option value="pix">Pix</option><option value="cartao">Cartão</option><option value="dinheiro">Dinheiro</option>
            </select>
          </label>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn" disabled={!enderecoId || enviando} onClick={finalizar}>{enviando ? "Enviando…" : "FINALIZAR E PAGAR"}</button>
        </section>
      )}
    </>
  );
}
