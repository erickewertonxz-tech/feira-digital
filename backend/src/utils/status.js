// Status oficiais e ordem permitida. Dono: Lucas Heitor
const STATUS_PEDIDO = {
  AGUARDANDO_PAGAMENTO: 'aguardando_pagamento',
  EM_SEPARACAO: 'em_separacao',
  NO_HUB: 'no_hub',
  EMBALADO: 'embalado',
  EM_ENTREGA: 'em_entrega',
  ENTREGUE: 'entregue',
  CANCELADO: 'cancelado',
};

const STATUS_SUBPEDIDO = {
  PENDENTE: 'pendente',
  SEPARADO: 'separado',
  RECEBIDO_HUB: 'recebido_hub',
};

const STATUS_ITEM = { OK: 'ok', EM_FALTA: 'em_falta' };

// Para cada status atual, quais status podem vir depois.
const TRANSICOES = {
  aguardando_pagamento: ['em_separacao', 'cancelado'],
  em_separacao: ['no_hub', 'cancelado'],
  no_hub: ['embalado'],
  embalado: ['em_entrega'],
  em_entrega: ['entregue'],
  entregue: [],
  cancelado: [],
};

function podeTransicionar(atual, novo) {
  return (TRANSICOES[atual] || []).includes(novo);
}

module.exports = { STATUS_PEDIDO, STATUS_SUBPEDIDO, STATUS_ITEM, podeTransicionar };
