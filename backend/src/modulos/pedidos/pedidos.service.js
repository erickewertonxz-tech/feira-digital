// Pedidos, subpedidos e visão do feirante. Dono: Vinícius
// Para mudar status do pedido o esqueleto manda usar atualizarStatusPedido do módulo hub.
// Enquanto ela não existe (Lucas), o cancelamento aqui e o pagamento (pagamento.service.js)
// gravam o status direto, sempre conferindo podeTransicionar. Trocar quando a do Hub entrar.
const { query, transacao } = require('../../config/db');
const ErroHttp = require('../../utils/ErroHttp');
const calculos = require('../../utils/calculos');
const { STATUS_SUBPEDIDO, podeTransicionar } = require('../../utils/status');
const { proximaFeira, limiteDaFeira } = require('../../utils/prazoFeira');

// ---------- Apoio ----------

function inteiro(valor, campo, minimo = 1, maximo = 2147483647) {
  const n = typeof valor === 'string' && /^\d+$/.test(valor) ? Number(valor) : valor;
  if (!Number.isInteger(n) || n < minimo || n > maximo) throw new ErroHttp(400, `${campo} inválido`);
  return n;
}

// Taxa única de entrega, vinda do ambiente (TAXA_ENTREGA)
function taxaEntrega() {
  const taxa = Number(process.env.TAXA_ENTREGA);
  if (process.env.TAXA_ENTREGA === undefined || !Number.isFinite(taxa) || taxa < 0) {
    throw new Error('Variável de ambiente TAXA_ENTREGA ausente ou inválida');
  }
  return calculos.arredondar(taxa);
}

// Valida o corpo do checkout e junta itens repetidos do mesmo produto
function validarEntrada({ endereco_id, feira_id, itens } = {}) {
  const enderecoId = inteiro(endereco_id, 'endereco_id');
  const feiraId = inteiro(feira_id, 'feira_id');
  if (!Array.isArray(itens) || itens.length === 0) {
    throw new ErroHttp(400, 'itens deve ser uma lista com pelo menos um item');
  }
  if (itens.length > 50) throw new ErroHttp(400, 'itens aceita no máximo 50 itens');
  const porProduto = new Map();
  for (const item of itens) {
    const produtoId = inteiro(item && item.produto_id, 'produto_id');
    const quantidade = inteiro(item && item.quantidade, 'quantidade', 1, 999);
    porProduto.set(produtoId, (porProduto.get(produtoId) || 0) + quantidade);
  }
  return { enderecoId, feiraId, itens: [...porProduto].map(([produto_id, quantidade]) => ({ produto_id, quantidade })) };
}

// Executa SQL num client de transação (client.query) ou direto no pool (query)
const executorDe = (client) =>
  client ? async (sql, params) => (await client.query(sql, params)).rows : query;

const COLUNAS_PEDIDO = `id, cliente_id, endereco_id, feira_id, to_char(data_feira, 'YYYY-MM-DD') AS data_feira,
  status, taxa_entrega::float8 AS taxa_entrega, total::float8 AS total, criado_em`;

const SQL_ITENS = `SELECT i.id, i.subpedido_id, i.produto_id, p.nome AS produto_nome, p.unidade,
       i.quantidade, i.preco_unitario::float8 AS preco_unitario, i.status
  FROM item_pedido i JOIN produto p ON p.id = i.produto_id`;

// Monta o pedido com subpedidos (por banca) e itens. `executar(sql, params)` devolve as linhas.
async function montarPedido(executar, pedidoId, clienteId) {
  const [pedido] = await executar(
    `SELECT ${COLUNAS_PEDIDO} FROM pedido WHERE id = $1 AND cliente_id = $2`,
    [pedidoId, clienteId]
  );
  if (!pedido) throw new ErroHttp(404, 'Pedido não encontrado');

  const subpedidos = await executar(
    `SELECT s.id, s.banca_id, b.nome AS banca_nome, s.status, s.comissao::float8 AS comissao
       FROM subpedido s JOIN banca b ON b.id = s.banca_id
      WHERE s.pedido_id = $1 ORDER BY s.id`,
    [pedidoId]
  );
  const itens = subpedidos.length === 0 ? [] : await executar(
    `${SQL_ITENS} WHERE i.subpedido_id = ANY($1) ORDER BY i.id`,
    [subpedidos.map((s) => s.id)]
  );
  return {
    ...pedido,
    subpedidos: subpedidos.map((s) => {
      const doSub = itens.filter((i) => i.subpedido_id === s.id);
      return { ...s, subtotal: calculos.calcularSubtotal(doSub), itens: doSub };
    }),
  };
}

// ---------- Checkout ----------

// itens: [{ produto_id, quantidade }]. Tudo numa transação: se algo falhar, nada é gravado.
async function criarPedido(clienteId, corpo) {
  const { enderecoId, feiraId, itens } = validarEntrada(corpo);
  const taxa = taxaEntrega();

  return transacao(async (client) => {
    const q = executorDe(client);

    const [endereco] = await q('SELECT id FROM endereco WHERE id = $1 AND usuario_id = $2',
      [enderecoId, clienteId]);
    if (!endereco) throw new ErroHttp(404, 'Endereço não encontrado');

    const [feira] = await q('SELECT id, dia_semana, horario_corte FROM feira WHERE id = $1', [feiraId]);
    if (!feira) throw new ErroHttp(404, 'Feira não encontrada');

    const prazo = proximaFeira(feira.dia_semana, feira.horario_corte);
    if (prazo.encerrado) {
      throw new ErroHttp(409, `Pedidos para a feira de ${prazo.dataFeira} encerraram em ${prazo.limite}`);
    }

    // Trava os produtos (em ordem de id, para evitar deadlock) até o fim da transação
    const produtos = await q(
      `SELECT p.id, p.banca_id, p.nome, p.preco::float8 AS preco, p.estoque, p.ativo, b.feira_id
         FROM produto p JOIN banca b ON b.id = p.banca_id
        WHERE p.id = ANY($1) ORDER BY p.id FOR UPDATE OF p`,
      [itens.map((i) => i.produto_id)]
    );
    const porId = new Map(produtos.map((p) => [p.id, p]));

    const linhas = itens.map(({ produto_id, quantidade }) => {
      const produto = porId.get(produto_id);
      if (!produto) throw new ErroHttp(404, `Produto ${produto_id} não encontrado`);
      if (!produto.ativo) throw new ErroHttp(409, `Produto "${produto.nome}" não está mais disponível`);
      if (produto.feira_id !== feiraId) throw new ErroHttp(400, `Produto "${produto.nome}" não é desta feira`);
      if (produto.estoque < quantidade) {
        throw new ErroHttp(409, `Estoque insuficiente para "${produto.nome}" (disponível: ${produto.estoque})`);
      }
      return { produto_id, quantidade, banca_id: produto.banca_id, preco_unitario: produto.preco };
    });

    // Um subpedido por banca, com subtotal e comissão próprios
    const porBanca = new Map();
    for (const linha of linhas) {
      if (!porBanca.has(linha.banca_id)) porBanca.set(linha.banca_id, []);
      porBanca.get(linha.banca_id).push(linha);
    }
    const subtotais = [...porBanca.values()].map((doGrupo) => calculos.calcularSubtotal(doGrupo));
    const total = calculos.calcularTotal(subtotais, taxa);

    const [pedido] = await q(
      `INSERT INTO pedido (cliente_id, endereco_id, feira_id, data_feira, taxa_entrega, total)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [clienteId, enderecoId, feiraId, prazo.dataFeira, taxa, total]
    );

    let posicao = 0;
    for (const [bancaId, doGrupo] of porBanca) {
      const comissao = calculos.calcularComissao(subtotais[posicao]);
      posicao += 1;
      const [sub] = await q(
        'INSERT INTO subpedido (pedido_id, banca_id, comissao) VALUES ($1, $2, $3) RETURNING id',
        [pedido.id, bancaId, comissao]
      );
      for (const linha of doGrupo) {
        // preco_unitario é copiado agora: mudanças futuras no preço não afetam este pedido
        await q(
          `INSERT INTO item_pedido (subpedido_id, produto_id, quantidade, preco_unitario)
           VALUES ($1, $2, $3, $4)`,
          [sub.id, linha.produto_id, linha.quantidade, linha.preco_unitario]
        );
        const baixa = await q(
          'UPDATE produto SET estoque = estoque - $1 WHERE id = $2 AND estoque >= $1 RETURNING id',
          [linha.quantidade, linha.produto_id]
        );
        if (baixa.length !== 1) throw new ErroHttp(409, 'Estoque insuficiente');
      }
    }
    return montarPedido(q, pedido.id, clienteId);
  });
}

// ---------- Consulta do cliente ----------

function listarPedidosDoCliente(clienteId) {
  return query(`SELECT ${COLUNAS_PEDIDO} FROM pedido WHERE cliente_id = $1 ORDER BY id DESC`, [clienteId]);
}

function buscarPedidoDoCliente(clienteId, pedidoId) {
  return montarPedido(query, inteiro(pedidoId, 'id'), clienteId);
}

// ---------- Cancelamento ----------

// Só antes do corte da feira DESTE pedido. Devolve o estoque dos itens que não faltaram.
async function cancelarPedido(clienteId, pedidoId) {
  const id = inteiro(pedidoId, 'id');
  return transacao(async (client) => {
    const q = executorDe(client);
    const [pedido] = await q(
      `SELECT p.id, p.status, to_char(p.data_feira, 'YYYY-MM-DD') AS data_feira, f.horario_corte
         FROM pedido p JOIN feira f ON f.id = p.feira_id
        WHERE p.id = $1 AND p.cliente_id = $2 FOR UPDATE OF p`,
      [id, clienteId]
    );
    if (!pedido) throw new ErroHttp(404, 'Pedido não encontrado');
    if (!podeTransicionar(pedido.status, 'cancelado') || !['aguardando_pagamento', 'em_separacao'].includes(pedido.status)) {
      throw new ErroHttp(409, 'Este pedido não pode mais ser cancelado');
    }
    const prazo = limiteDaFeira(pedido.data_feira, pedido.horario_corte);
    if (prazo.encerrado) {
      throw new ErroHttp(409, `Cancelamento não permitido: o corte desta feira foi em ${prazo.limite}`);
    }

    // Itens em_falta não voltam ao estoque: o produto realmente faltou
    await q(
      `UPDATE produto p SET estoque = p.estoque + i.quantidade
         FROM item_pedido i JOIN subpedido s ON s.id = i.subpedido_id
        WHERE s.pedido_id = $1 AND i.produto_id = p.id AND i.status = 'ok'`,
      [id]
    );
    await q("UPDATE pagamento SET status = 'estornado' WHERE pedido_id = $1", [id]);
    await q("UPDATE pedido SET status = 'cancelado' WHERE id = $1", [id]);
    return montarPedido(q, id, clienteId);
  });
}

// ---------- Visão do feirante ----------

async function listarSubpedidosDoFeirante(feiranteId, status) {
  const params = [feiranteId];
  let filtro = '';
  if (status !== undefined) {
    if (!Object.values(STATUS_SUBPEDIDO).includes(status)) throw new ErroHttp(400, 'status inválido');
    params.push(status);
    filtro = 'AND s.status = $2';
  }
  // Só mostra pedidos já pagos e não cancelados
  const subs = await query(
    `SELECT s.id, s.pedido_id, s.banca_id, s.status, s.comissao::float8 AS comissao,
            to_char(p.data_feira, 'YYYY-MM-DD') AS data_feira
       FROM subpedido s JOIN banca b ON b.id = s.banca_id JOIN pedido p ON p.id = s.pedido_id
      WHERE b.feirante_id = $1 AND p.status NOT IN ('aguardando_pagamento', 'cancelado') ${filtro}
      ORDER BY s.id DESC`,
    params
  );
  if (subs.length === 0) return [];
  const itens = await query(`${SQL_ITENS} WHERE i.subpedido_id = ANY($1) ORDER BY i.id`, [subs.map((s) => s.id)]);
  return subs.map((s) => {
    const doSub = itens.filter((i) => i.subpedido_id === s.id);
    return { ...s, subtotal: calculos.calcularSubtotal(doSub), itens: doSub };
  });
}

// Trava o subpedido garantindo que é de uma banca do feirante logado
async function buscarSubpedidoDoFeirante(q, subpedidoId, feiranteId) {
  const [sub] = await q(
    `SELECT s.id, s.pedido_id, s.status, p.status AS pedido_status
       FROM subpedido s JOIN banca b ON b.id = s.banca_id JOIN pedido p ON p.id = s.pedido_id
      WHERE s.id = $1 AND b.feirante_id = $2 FOR UPDATE OF s`,
    [subpedidoId, feiranteId]
  );
  if (!sub) throw new ErroHttp(404, 'Subpedido não encontrado');
  return sub;
}

// Recalcula comissão de cada subpedido e o total do pedido (itens em_falta saem da conta).
// Usada pelo Hub: recalcularTotalPedido(pedidoId, client). Sem client, usa o pool.
async function recalcularTotalPedido(pedidoId, client) {
  const q = executorDe(client);
  const [pedido] = await q('SELECT taxa_entrega::float8 AS taxa_entrega FROM pedido WHERE id = $1', [pedidoId]);
  if (!pedido) throw new ErroHttp(404, 'Pedido não encontrado');
  const subs = await q('SELECT id FROM subpedido WHERE pedido_id = $1 ORDER BY id', [pedidoId]);
  const itens = subs.length === 0 ? [] : await q(
    `SELECT subpedido_id, quantidade, preco_unitario::float8 AS preco_unitario, status
       FROM item_pedido WHERE subpedido_id = ANY($1)`,
    [subs.map((s) => s.id)]
  );
  const subtotais = [];
  for (const sub of subs) {
    const subtotal = calculos.calcularSubtotal(itens.filter((i) => i.subpedido_id === sub.id));
    subtotais.push(subtotal);
    await q('UPDATE subpedido SET comissao = $1 WHERE id = $2', [calculos.calcularComissao(subtotal), sub.id]);
  }
  const total = calculos.calcularTotal(subtotais, pedido.taxa_entrega);
  await q('UPDATE pedido SET total = $1 WHERE id = $2', [total, pedidoId]);
  return total;
}

async function marcarItem(feiranteId, subpedidoId, itemId, status) {
  const subId = inteiro(subpedidoId, 'id');
  const itId = inteiro(itemId, 'itemId');
  if (!['ok', 'em_falta'].includes(status)) throw new ErroHttp(400, "status deve ser 'ok' ou 'em_falta'");

  return transacao(async (client) => {
    const q = executorDe(client);
    const sub = await buscarSubpedidoDoFeirante(q, subId, feiranteId);
    if (sub.pedido_status !== 'em_separacao' || sub.status !== 'pendente') {
      throw new ErroHttp(409, 'Este subpedido não aceita mais alterações nos itens');
    }
    const [item] = await q(
      'UPDATE item_pedido SET status = $1 WHERE id = $2 AND subpedido_id = $3 RETURNING id, status',
      [status, itId, subId]
    );
    if (!item) throw new ErroHttp(404, 'Item não encontrado neste subpedido');
    await recalcularTotalPedido(sub.pedido_id, client);
    return item;
  });
}

async function marcarSubpedidoSeparado(feiranteId, subpedidoId) {
  const subId = inteiro(subpedidoId, 'id');
  return transacao(async (client) => {
    const q = executorDe(client);
    const sub = await buscarSubpedidoDoFeirante(q, subId, feiranteId);
    if (sub.pedido_status !== 'em_separacao') throw new ErroHttp(409, 'O pedido não está em separação');
    if (sub.status !== 'pendente') throw new ErroHttp(409, 'Este subpedido já foi marcado como separado');
    const [atualizado] = await q(
      "UPDATE subpedido SET status = 'separado' WHERE id = $1 RETURNING id, status",
      [subId]
    );
    return atualizado;
  });
}

module.exports = {
  criarPedido, listarPedidosDoCliente, buscarPedidoDoCliente, cancelarPedido,
  listarSubpedidosDoFeirante, marcarItem, marcarSubpedidoSeparado, recalcularTotalPedido,
};
