// /api/hub e /api/entregador
const router = require('express').Router();
const c = require('./hub.controller');
const { autenticar } = require('../../middlewares/auth');
const { exigirPerfil } = require('../../middlewares/perfil');

const hub = [autenticar, exigirPerfil('hub')];
const entregador = [autenticar, exigirPerfil('entregador')];

router.get('/hub/pedidos', ...hub, c.fila);
router.put('/hub/subpedidos/:id/recebido', ...hub, c.receber);
router.put('/hub/pedidos/:id/embalado', ...hub, c.embalar);
router.get('/hub/entregadores', ...hub, c.entregadores);
router.put('/hub/pedidos/:id/entregador', ...hub, c.atribuir);

router.get('/entregador/entregas', ...entregador, c.minhasEntregas);
router.put('/entregador/entregas/:id/entregue', ...entregador, c.entregar);

module.exports = router;
