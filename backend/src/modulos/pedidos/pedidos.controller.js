const pedidos = require('./pedidos.service');
const pagamento = require('./pagamento.service');
const a = require('../../utils/assincrono');

exports.criar = a(async (req, res) => res.status(201).json(await pedidos.criarPedido(req.usuario.id, req.body)));
exports.pagar = a(async (req, res) =>
  res.status(201).json(await pagamento.pagarPedidoSimulado(req.usuario.id, Number(req.params.id), req.body.metodo)));
exports.listar = a(async (req, res) => res.json(await pedidos.listarPedidosDoCliente(req.usuario.id)));
exports.detalhar = a(async (req, res) =>
  res.json(await pedidos.buscarPedidoDoCliente(req.usuario.id, Number(req.params.id))));
exports.cancelar = a(async (req, res) => res.json(await pedidos.cancelarPedido(req.usuario.id, Number(req.params.id))));
exports.subpedidosDoFeirante = a(async (req, res) =>
  res.json(await pedidos.listarSubpedidosDoFeirante(req.usuario.id, req.query.status)));
exports.marcarItem = a(async (req, res) =>
  res.json(await pedidos.marcarItem(req.usuario.id, Number(req.params.id), Number(req.params.itemId), req.body.status)));
exports.marcarSeparado = a(async (req, res) =>
  res.json(await pedidos.marcarSubpedidoSeparado(req.usuario.id, Number(req.params.id))));
