const s = require('./catalogo.service');
const a = require('../../utils/assincrono');

exports.listarFeiras = a(async (req, res) => res.json(await s.listarFeiras()));
exports.criarFeira = a(async (req, res) => res.status(201).json(await s.criarFeira(req.body)));
exports.listarBancasDaFeira = a(async (req, res) => res.json(await s.listarBancasDaFeira(Number(req.params.id))));
exports.detalharBanca = a(async (req, res) => res.json(await s.buscarBanca(Number(req.params.id))));
exports.criarBanca = a(async (req, res) => res.status(201).json(await s.criarBanca(req.body)));
exports.atualizarBanca = a(async (req, res) =>
  res.json(await s.atualizarBanca(Number(req.params.id), req.usuario.id, req.body)));
exports.listarCategorias = a(async (req, res) => res.json(await s.listarCategorias()));
exports.listarProdutos = a(async (req, res) => res.json(await s.listarProdutos(req.query)));
exports.detalharProduto = a(async (req, res) => res.json(await s.buscarProduto(Number(req.params.id))));
exports.criarProduto = a(async (req, res) => res.status(201).json(await s.criarProduto(req.usuario.id, req.body)));
exports.atualizarProduto = a(async (req, res) =>
  res.json(await s.atualizarProduto(Number(req.params.id), req.usuario.id, req.body)));
exports.desativarProduto = a(async (req, res) => {
  await s.desativarProduto(Number(req.params.id), req.usuario.id);
  res.status(204).end();
});
