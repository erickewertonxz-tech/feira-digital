// Pagamento simulado. Dono: Vinícius
// Aprova sempre, grava em `pagamento` e move o pedido para 'em_separacao'.
// O esqueleto manda mudar status pelo atualizarStatusPedido do Hub (Lucas). Enquanto ela
// não existe, o status é gravado aqui, conferindo podeTransicionar. Trocar quando a do Hub entrar.
const { transacao } = require('../../config/db');
const ErroHttp = require('../../utils/ErroHttp');
const { podeTransicionar } = require('../../utils/status');
const { buscarPedidoDoCliente } = require('./pedidos.service');

const METODOS = ['pix', 'cartao', 'dinheiro'];

// metodo: 'pix' | 'cartao' | 'dinheiro' (se não vier, assume 'pix')
async function pagarPedidoSimulado(clienteId, pedidoId, metodo = 'pix') {
  if (!Number.isInteger(pedidoId) || pedidoId <= 0) throw new ErroHttp(400, 'id inválido');
  if (!METODOS.includes(metodo)) throw new ErroHttp(400, `metodo deve ser: ${METODOS.join(', ')}`);

  await transacao(async (client) => {
    const { rows } = await client.query(
      'SELECT id, status, total FROM pedido WHERE id = $1 AND cliente_id = $2 FOR UPDATE',
      [pedidoId, clienteId]
    );
    if (rows.length === 0) throw new ErroHttp(404, 'Pedido não encontrado');
    const pedido = rows[0];
    if (pedido.status !== 'aguardando_pagamento' || !podeTransicionar(pedido.status, 'em_separacao')) {
      throw new ErroHttp(409, 'Este pedido não está aguardando pagamento');
    }
    await client.query(
      "INSERT INTO pagamento (pedido_id, metodo, valor, status) VALUES ($1, $2, $3, 'aprovado')",
      [pedidoId, metodo, pedido.total]
    );
    await client.query("UPDATE pedido SET status = 'em_separacao' WHERE id = $1", [pedidoId]);
  });
  return buscarPedidoDoCliente(clienteId, pedidoId);
}

module.exports = { pagarPedidoSimulado };
