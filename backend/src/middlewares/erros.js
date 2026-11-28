// Tratamento central de erros. Dono: Luis Alberto
function rotaNaoEncontrada(req, res, next) {
  res.status(404).json({ erro: 'Rota não encontrada' });
}

function tratarErros(err, req, res, next) {
  if (err.status) {
    return res.status(err.status).json({ erro: err.message });
  }
  console.error(err); // detalhe só no log
  res.status(500).json({ erro: 'Erro interno do servidor' });
}

module.exports = { rotaNaoEncontrada, tratarErros };
