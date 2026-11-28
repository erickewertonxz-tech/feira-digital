// /api/usuarios e /api/enderecos (montado em /api no app.js)
const router = require('express').Router();
const auth = require('./auth.controller');
const usuarios = require('./usuarios.controller');
const { autenticar } = require('../../middlewares/auth');
const { exigirPerfil } = require('../../middlewares/perfil');

router.put('/usuarios/eu', autenticar, auth.atualizarEu);
router.post('/usuarios', autenticar, exigirPerfil('admin'), auth.criarUsuario);

router.get('/enderecos', autenticar, exigirPerfil('cliente'), usuarios.listarEnderecos);
router.post('/enderecos', autenticar, exigirPerfil('cliente'), usuarios.criarEndereco);
router.delete('/enderecos/:id', autenticar, exigirPerfil('cliente'), usuarios.removerEndereco);

module.exports = router;
