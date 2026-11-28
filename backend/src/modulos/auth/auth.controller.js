const service = require('./auth.service');
const assincrono = require('../../utils/assincrono');

exports.cadastro = assincrono(async (req, res) => res.status(201).json(await service.cadastrar(req.body)));
exports.login = assincrono(async (req, res) => res.json(await service.login(req.body)));
exports.eu = assincrono(async (req, res) => res.json(await service.buscarPorId(req.usuario.id)));
exports.atualizarEu = assincrono(async (req, res) => res.json(await service.atualizarPerfil(req.usuario.id, req.body)));
exports.criarUsuario = assincrono(async (req, res) => res.status(201).json(await service.criarUsuarioAdmin(req.body)));
