// Valida o token JWT e preenche req.usuario = { id, perfil }. Dono: Luis Alberto
const jwt = require('jsonwebtoken');
const ErroHttp = require('../utils/ErroHttp');

function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization || '';
  const [tipo, token] = cabecalho.split(' ');
  if (tipo !== 'Bearer' || !token) {
    return next(new ErroHttp(401, 'Token ausente'));
  }
  try {
    const dados = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: dados.id, perfil: dados.perfil };
    next();
  } catch (e) {
    next(new ErroHttp(401, 'Token inválido ou expirado'));
  }
}

module.exports = { autenticar };
