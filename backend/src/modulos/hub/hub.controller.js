const s = require('./hub.service');
const a = require('../../utils/assincrono');

exports.fila = a(async (req, res) => res.json(await s.listarFilaHub(req.query.status)));
exports.receber = a(async (req, res) => res.json(await s.confirmarRecebimento(Number(req.params.id))));
exports.embalar = a(async (req, res) => res.json(await s.marcarEmbalado(Number(req.params.id))));
exports.entregadores = a(async (req, res) => res.json(await s.listarEntregadores()));
exports.atribuir = a(async (req, res) =>
  res.json(await s.atribuirEntregador(Number(req.params.id), Number(req.body.entregador_id))));
exports.minhasEntregas = a(async (req, res) => res.json(await s.listarEntregasDoEntregador(req.usuario.id)));
exports.entregar = a(async (req, res) =>
  res.json(await s.confirmarEntrega(req.usuario.id, Number(req.params.id))));
