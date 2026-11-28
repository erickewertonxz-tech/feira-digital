// Exige um dos perfis informados. Uso: exigirPerfil('hub') ou exigirPerfil('feirante', 'admin')
// Dono: Luis Alberto
const ErroHttp = require('../utils/ErroHttp');

function exigirPerfil(...perfis) {
  return (req, res, next) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) {
      return next(new ErroHttp(403, 'Sem permissão para esta ação'));
    }
    next();
  };
}

module.exports = { exigirPerfil };
