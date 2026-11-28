// Usado nos stubs enquanto a função não é escrita. Apague o uso quando implementar.
const ErroHttp = require('./ErroHttp');
module.exports = (nome) => {
  throw new ErroHttp(501, `${nome} ainda não implementado`);
};
