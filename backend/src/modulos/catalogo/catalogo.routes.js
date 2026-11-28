// /api/feiras, /api/bancas, /api/categorias, /api/produtos
const router = require('express').Router();
const c = require('./catalogo.controller');
const { autenticar } = require('../../middlewares/auth');
const { exigirPerfil } = require('../../middlewares/perfil');

// públicas
router.get('/feiras', c.listarFeiras);
router.get('/feiras/:id/bancas', c.listarBancasDaFeira);
router.get('/bancas/:id', c.detalharBanca);
router.get('/categorias', c.listarCategorias);
router.get('/produtos', c.listarProdutos);
router.get('/produtos/:id', c.detalharProduto);

// admin
router.post('/feiras', autenticar, exigirPerfil('admin'), c.criarFeira);
router.post('/bancas', autenticar, exigirPerfil('admin'), c.criarBanca);

// feirante
router.put('/bancas/:id', autenticar, exigirPerfil('feirante'), c.atualizarBanca);
router.post('/produtos', autenticar, exigirPerfil('feirante'), c.criarProduto);
router.put('/produtos/:id', autenticar, exigirPerfil('feirante'), c.atualizarProduto);
router.delete('/produtos/:id', autenticar, exigirPerfil('feirante'), c.desativarProduto);

module.exports = router;
