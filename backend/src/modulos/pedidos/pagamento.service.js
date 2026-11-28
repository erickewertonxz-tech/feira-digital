// Pagamento simulado. Dono: Vinícius
// TODO: gravar em `pagamento` com status 'aprovado' e mover o pedido para 'em_separacao'.
const naoImplementado = require('../../utils/naoImplementado');

// metodo: 'pix' | 'cartao' | 'dinheiro'
async function pagarPedidoSimulado(clienteId, pedidoId, metodo) { return naoImplementado('pagarPedidoSimulado'); }

module.exports = { pagarPedidoSimulado };
