// Pedidos, subpedidos e visão do feirante. Dono: Vinícius
// TODO (Vinícius): implementar. criarPedido deve rodar dentro de transacao().
// Para mudar status do pedido, use atualizarStatusPedido do módulo hub (não faça UPDATE direto).
const { query, transacao } = require('../../config/db');
const ErroHttp = require('../../utils/ErroHttp');
const naoImplementado = require('../../utils/naoImplementado');
const { STATUS_PEDIDO, STATUS_SUBPEDIDO, STATUS_ITEM } = require('../../utils/status');
const calculos = require('../../utils/calculos');

// itens: [{ produto_id, quantidade }]
async function criarPedido(clienteId, { endereco_id, feira_id, itens }) { return naoImplementado('criarPedido'); }
async function listarPedidosDoCliente(clienteId) { return naoImplementado('listarPedidosDoCliente'); }
async function buscarPedidoDoCliente(clienteId, pedidoId) { return naoImplementado('buscarPedidoDoCliente'); }
async function cancelarPedido(clienteId, pedidoId) { return naoImplementado('cancelarPedido'); }
async function listarSubpedidosDoFeirante(feiranteId, status) { return naoImplementado('listarSubpedidosDoFeirante'); }
async function marcarItem(feiranteId, subpedidoId, itemId, status) { return naoImplementado('marcarItem'); }
async function marcarSubpedidoSeparado(feiranteId, subpedidoId) { return naoImplementado('marcarSubpedidoSeparado'); }
async function recalcularTotalPedido(pedidoId, client) { return naoImplementado('recalcularTotalPedido'); } // usada pelo Hub

module.exports = {
  criarPedido, listarPedidosDoCliente, buscarPedidoDoCliente, cancelarPedido,
  listarSubpedidosDoFeirante, marcarItem, marcarSubpedidoSeparado, recalcularTotalPedido,
};
