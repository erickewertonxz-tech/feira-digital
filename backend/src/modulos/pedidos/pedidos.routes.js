// /api/pedidos, /api/feirante, /api/subpedidos
const router = require('express').Router();
const c = require('./pedidos.controller');
const { autenticar } = require('../../middlewares/auth');
const { exigirPerfil } = require('../../middlewares/perfil');

const cliente = [autenticar, exigirPerfil('cliente')];
const feirante = [autenticar, exigirPerfil('feirante')];

router.post('/pedidos', ...cliente, c.criar);
router.post('/pedidos/:id/pagamento', ...cliente, c.pagar);
router.get('/pedidos', ...cliente, c.listar);
router.get('/pedidos/:id', ...cliente, c.detalhar);
router.post('/pedidos/:id/cancelar', ...cliente, c.cancelar);

router.get('/feirante/subpedidos', ...feirante, c.subpedidosDoFeirante);
router.put('/subpedidos/:id/itens/:itemId', ...feirante, c.marcarItem);
router.put('/subpedidos/:id/separado', ...feirante, c.marcarSeparado);

module.exports = router;
