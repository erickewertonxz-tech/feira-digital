// Cálculos de valores. Dono: Vinícius
// Os valores são somados em centavos (números inteiros) para evitar erros de ponto
// flutuante (ex.: 0.1 + 0.2). O resultado volta em reais, com 2 casas decimais.

// Converte reais para centavos, validando o valor
function emCentavos(valor, campo = 'valor') {
  const n = typeof valor === 'string' ? Number(valor) : valor;
  if (typeof n !== 'number' || !Number.isFinite(n)) {
    throw new Error(`${campo} inválido: ${valor}`);
  }
  return Math.round(Math.abs(n) * 100 + 1e-8) * (n < 0 ? -1 : 1);
}

// Lê uma variável de ambiente numérica (taxa e comissão não ficam fixas no código)
function lerVariavel(nome) {
  const bruto = process.env[nome];
  const n = Number(bruto);
  if (bruto === undefined || bruto === '' || !Number.isFinite(n) || n < 0) {
    throw new Error(`Variável de ambiente ${nome} ausente ou inválida`);
  }
  return n;
}

// Arredonda para 2 casas (metade para longe do zero): 1.005 -> 1.01
function arredondar(valor) {
  return emCentavos(valor) / 100;
}

// Soma quantidade * preco_unitario dos itens, ignorando os 'em_falta'
// Aceita preco_unitario como número ou texto (o pg devolve NUMERIC como texto)
function calcularSubtotal(itens = []) {
  const centavos = itens
    .filter((item) => item.status !== 'em_falta')
    .reduce((soma, item) => {
      const { quantidade } = item;
      if (!Number.isInteger(quantidade) || quantidade <= 0) {
        throw new Error(`quantidade inválida: ${quantidade}`);
      }
      return soma + emCentavos(item.preco_unitario, 'preco_unitario') * quantidade;
    }, 0);
  return centavos / 100;
}

// Comissão da plataforma sobre o subtotal de uma banca (COMISSAO_PERCENTUAL, ex.: 10)
function calcularComissao(subtotal) {
  const percentual = lerVariavel('COMISSAO_PERCENTUAL');
  if (percentual > 100) throw new Error('COMISSAO_PERCENTUAL deve ser de 0 a 100');
  return Math.round((emCentavos(subtotal, 'subtotal') * percentual) / 100) / 100;
}

// Total do pedido = soma dos subtotais das bancas + taxa única de entrega
// Se a taxa não for informada, usa TAXA_ENTREGA do ambiente
function calcularTotal(subtotais = [], taxa) {
  const taxaCentavos = emCentavos(taxa === undefined ? lerVariavel('TAXA_ENTREGA') : taxa, 'taxa');
  const soma = subtotais.reduce((s, valor) => s + emCentavos(valor, 'subtotal'), 0);
  return (soma + taxaCentavos) / 100;
}

module.exports = { arredondar, calcularSubtotal, calcularComissao, calcularTotal };
