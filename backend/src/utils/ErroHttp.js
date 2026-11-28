// Erro da API. Uso: throw new ErroHttp(404, 'Produto não encontrado');
class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status; // 400, 401, 403, 404, 409
  }
}
module.exports = ErroHttp;
