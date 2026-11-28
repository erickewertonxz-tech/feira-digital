// Envolve um controller async para que erros cheguem ao middleware de erros.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
