const service = require('./auth.service');
const assincrono = require('../../utils/assincrono');

exports.listarEnderecos = assincrono(async (req, res) => res.json(await service.listarEnderecos(req.usuario.id)));
exports.criarEndereco = assincrono(async (req, res) => res.status(201).json(await service.criarEndereco(req.usuario.id, req.body)));
exports.removerEndereco = assincrono(async (req, res) => {
  await service.removerEndereco(req.usuario.id, Number(req.params.id));
  res.status(204).end();
});
