// Hub, status do pedido e entregas. Dono: Lucas Heitor
// atualizarStatusPedido é o ÚNICO lugar que escreve pedido.status depois do checkout:
// pagamento e cancelamento (módulo pedidos) e o fluxo do Hub chamam ela.
const { query, transacao } = require('../../config/db');
const ErroHttp = require('../../utils/ErroHttp');
const { STATUS_PEDIDO, STATUS_SUBPEDIDO, podeTransicionar } = require('../../utils/status');

// ---------- Apoio ----------

function inteiro(valor, campo) {
  if (!Number.isInteger(valor) || valor <= 0) throw new ErroHttp(400, `${campo} inválido`);
  return valor;
}

// Executa SQL num client de transação (client.query) ou direto no pool (query)
const executorDe = (client) =>
  client ? async (sql, params) => (await client.query(sql, params)).rows : query;

// Roda `fn(client)` na transação recebida ou abre uma nova
function naTransacao(client, fn) {
  return client ? fn(client) : transacao(fn);
}

// ---------- Status do pedido ----------

// Muda o status do pedido conferindo a ordem permitida (409 se for fora de ordem).
// Se receber `client`, participa da transação de quem chamou; senão abre uma própria.
async function atualizarStatusPedido(pedidoId, novo, client) {
  if (!Object.values(STATUS_PEDIDO).includes(novo)) throw new ErroHttp(400, 'status inválido');
  return naTransacao(client, async (c) => {
    const q = executorDe(c);
    const [pedido] = await q('SELECT id, status FROM pedido WHERE id = $1 FOR UPDATE', [pedidoId]);
    if (!pedido) throw new ErroHttp(404, 'Pedido não encontrado');
    if (!podeTransicionar(pedido.status, novo)) {
      throw new ErroHttp(409, `Não é possível mudar o pedido de "${pedido.status}" para "${novo}"`);
    }
    await q('UPDATE pedido SET status = $1 WHERE id = $2', [novo, pedidoId]);
    return { id: pedidoId, status: novo };
  });
}

// ---------- Fila do Hub ----------

// Pedidos já pagos, com as bancas e os itens. Sem filtro, mostra os que ainda estão em andamento.
async function listarFilaHub(status) {
  const params = [];
  let filtro = "p.status IN ('em_separacao', 'no_hub', 'embalado', 'em_entrega')";
  if (status !== undefined) {
    if (!Object.values(STATUS_PEDIDO).includes(status)) throw new ErroHttp(400, 'status inválido');
    params.push(status);
    filtro = 'p.status = $1';
  }
  const pedidos = await query(
    `SELECT p.id, p.status, to_char(p.data_feira, 'YYYY-MM-DD') AS data_feira, p.total::float8 AS total,
            u.nome AS cliente_nome, u.telefone AS cliente_telefone,
            e.rua, e.numero, e.bairro, e.cidade, e.complemento
       FROM pedido p JOIN usuario u ON u.id = p.cliente_id JOIN endereco e ON e.id = p.endereco_id
      WHERE ${filtro} ORDER BY p.data_feira, p.id`,
    params
  );
  if (pedidos.length === 0) return [];
  const ids = pedidos.map((p) => p.id);
  const subs = await query(
    `SELECT s.id, s.pedido_id, s.banca_id, b.nome AS banca_nome, s.status
       FROM subpedido s JOIN banca b ON b.id = s.banca_id WHERE s.pedido_id = ANY($1) ORDER BY s.id`,
    [ids]
  );
  const itens = await query(
    `SELECT i.id, i.subpedido_id, pr.nome AS produto_nome, pr.unidade, i.quantidade, i.status
       FROM item_pedido i JOIN produto pr ON pr.id = i.produto_id
      WHERE i.subpedido_id = ANY($1) ORDER BY i.id`,
    [subs.map((s) => s.id)]
  );
  return pedidos.map((p) => ({
    ...p,
    subpedidos: subs.filter((s) => s.pedido_id === p.id)
      .map((s) => ({ ...s, itens: itens.filter((i) => i.subpedido_id === s.id) })),
  }));
}

// ---------- Recebimento por banca ----------

// O Hub confirma que a banca entregou. Quando TODAS as bancas do pedido chegaram,
// o pedido passa para 'no_hub'.
async function confirmarRecebimento(subpedidoId) {
  const id = inteiro(subpedidoId, 'id');
  return transacao(async (client) => {
    const q = executorDe(client);
    const [sub] = await q(
      `SELECT s.id, s.pedido_id, s.status, p.status AS pedido_status
         FROM subpedido s JOIN pedido p ON p.id = s.pedido_id
        WHERE s.id = $1 FOR UPDATE OF s, p`,
      [id]
    );
    if (!sub) throw new ErroHttp(404, 'Subpedido não encontrado');
    if (sub.pedido_status !== STATUS_PEDIDO.EM_SEPARACAO) {
      throw new ErroHttp(409, 'O pedido não está em separação');
    }
    if (sub.status === STATUS_SUBPEDIDO.RECEBIDO_HUB) throw new ErroHttp(409, 'Esta banca já foi recebida');
    if (sub.status !== STATUS_SUBPEDIDO.SEPARADO) {
      throw new ErroHttp(409, 'O feirante ainda não marcou este subpedido como separado');
    }
    await q('UPDATE subpedido SET status = $1 WHERE id = $2', [STATUS_SUBPEDIDO.RECEBIDO_HUB, id]);

    const [{ faltam }] = await q(
      "SELECT count(*)::int AS faltam FROM subpedido WHERE pedido_id = $1 AND status <> 'recebido_hub'",
      [sub.pedido_id]
    );
    let statusPedido = sub.pedido_status;
    if (faltam === 0) {
      statusPedido = (await atualizarStatusPedido(sub.pedido_id, STATUS_PEDIDO.NO_HUB, client)).status;
    }
    return { id, status: STATUS_SUBPEDIDO.RECEBIDO_HUB, pedido_id: sub.pedido_id, pedido_status: statusPedido, bancas_faltando: faltam };
  });
}

// ---------- Embalagem e entrega ----------

// Só depois que o Hub recebeu todas as bancas ('no_hub'); fora de ordem devolve 409
async function marcarEmbalado(pedidoId) {
  return atualizarStatusPedido(inteiro(pedidoId, 'id'), STATUS_PEDIDO.EMBALADO);
}

// Todos os entregadores, com quantas entregas cada um tem em andamento (o Hub escolhe)
function listarEntregadores() {
  return query(
    `SELECT u.id, u.nome, u.telefone,
            (SELECT count(*)::int FROM entrega e WHERE e.entregador_id = u.id AND e.status = 'em_entrega')
              AS entregas_em_andamento
       FROM usuario u WHERE u.perfil = 'entregador' ORDER BY u.nome`
  );
}

// Cria a entrega e muda o pedido para 'em_entrega' (precisa estar 'embalado')
async function atribuirEntregador(pedidoId, entregadorId) {
  const id = inteiro(pedidoId, 'id');
  const entId = inteiro(entregadorId, 'entregador_id');
  return transacao(async (client) => {
    const q = executorDe(client);
    const [entregador] = await q("SELECT id FROM usuario WHERE id = $1 AND perfil = 'entregador'", [entId]);
    if (!entregador) throw new ErroHttp(404, 'Entregador não encontrado');
    await atualizarStatusPedido(id, STATUS_PEDIDO.EM_ENTREGA, client); // 404 ou 409 se fora de ordem
    const [entrega] = await q(
      `INSERT INTO entrega (pedido_id, entregador_id, saida_em) VALUES ($1, $2, NOW())
       RETURNING id, pedido_id, entregador_id, status, saida_em`,
      [id, entId]
    );
    return entrega;
  });
}

// Só as entregas do próprio entregador, as em andamento primeiro
function listarEntregasDoEntregador(entregadorId) {
  return query(
    `SELECT e.id, e.pedido_id, e.status, e.saida_em, e.entregue_em, p.total::float8 AS total,
            u.nome AS cliente_nome, u.telefone AS cliente_telefone,
            a.rua, a.numero, a.bairro, a.cidade, a.complemento
       FROM entrega e JOIN pedido p ON p.id = e.pedido_id JOIN usuario u ON u.id = p.cliente_id
       JOIN endereco a ON a.id = p.endereco_id
      WHERE e.entregador_id = $1
      ORDER BY (e.status = 'em_entrega') DESC, e.id DESC`,
    [entregadorId]
  );
}

// O entregador confirma a entrega: entrega e pedido ficam 'entregue'
async function confirmarEntrega(entregadorId, entregaId) {
  const id = inteiro(entregaId, 'id');
  return transacao(async (client) => {
    const q = executorDe(client);
    const [entrega] = await q(
      'SELECT id, pedido_id, status FROM entrega WHERE id = $1 AND entregador_id = $2 FOR UPDATE',
      [id, entregadorId]
    );
    if (!entrega) throw new ErroHttp(404, 'Entrega não encontrada');
    if (entrega.status !== 'em_entrega') throw new ErroHttp(409, 'Esta entrega já foi confirmada');
    await atualizarStatusPedido(entrega.pedido_id, STATUS_PEDIDO.ENTREGUE, client);
    const [atualizada] = await q(
      `UPDATE entrega SET status = 'entregue', entregue_em = NOW() WHERE id = $1
       RETURNING id, pedido_id, status, saida_em, entregue_em`,
      [id]
    );
    return atualizada;
  });
}

module.exports = {
  atualizarStatusPedido, listarFilaHub, confirmarRecebimento, marcarEmbalado,
  listarEntregadores, atribuirEntregador, listarEntregasDoEntregador, confirmarEntrega,
};
