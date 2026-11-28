// Hub, status do pedido e entregas. Dono: Lucas Heitor
// TODO (Lucas): implementar. atualizarStatusPedido é o ÚNICO lugar que escreve pedido.status
// depois do checkout (use podeTransicionar; 409 se a ordem for inválida).
const { query } = require('../../config/db');
const ErroHttp = require('../../utils/ErroHttp');
const naoImplementado = require('../../utils/naoImplementado');
const { STATUS_PEDIDO, STATUS_SUBPEDIDO, podeTransicionar } = require('../../utils/status');

async function atualizarStatusPedido(pedidoId, novo, client) { return naoImplementado('atualizarStatusPedido'); }
async function listarFilaHub(status) { return naoImplementado('listarFilaHub'); }
async function confirmarRecebimento(subpedidoId) { return naoImplementado('confirmarRecebimento'); } // todos recebidos => 'no_hub'
async function marcarEmbalado(pedidoId) { return naoImplementado('marcarEmbalado'); }
async function listarEntregadores() { return naoImplementado('listarEntregadores'); }
async function atribuirEntregador(pedidoId, entregadorId) { return naoImplementado('atribuirEntregador'); } // cria `entrega`, pedido => 'em_entrega'
async function listarEntregasDoEntregador(entregadorId) { return naoImplementado('listarEntregasDoEntregador'); }
async function confirmarEntrega(entregadorId, entregaId) { return naoImplementado('confirmarEntrega'); } // pedido => 'entregue'

module.exports = {
  atualizarStatusPedido, listarFilaHub, confirmarRecebimento, marcarEmbalado,
  listarEntregadores, atribuirEntregador, listarEntregasDoEntregador, confirmarEntrega,
};
