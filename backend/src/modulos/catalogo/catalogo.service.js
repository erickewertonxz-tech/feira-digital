// Feiras, bancas, categorias e produtos. Dono: Raoni
// Regras de negócio e consultas SQL (sempre parametrizadas: $1, $2...).
const { query } = require('../../config/db');
const ErroHttp = require('../../utils/ErroHttp');

// ---------- Apoio ----------

// Executa a consulta e traduz erros conhecidos do Postgres para erros da API
async function consultar(sql, params = []) {
  try {
    return await query(sql, params);
  } catch (erro) {
    if (erro.code === '23505') throw new ErroHttp(409, 'Registro já existe');
    if (erro.code === '23503') throw new ErroHttp(400, 'Referência inexistente');
    throw erro;
  }
}

function inteiro(valor, campo, minimo = 1) {
  const n = typeof valor === 'string' && /^\d+$/.test(valor) ? Number(valor) : valor;
  if (!Number.isInteger(n) || n < minimo || n > 2147483647) {
    throw new ErroHttp(400, `${campo} inválido`);
  }
  return n;
}

function texto(valor, campo) {
  if (typeof valor !== 'string' || !valor.trim()) {
    throw new ErroHttp(400, `${campo} é obrigatório`);
  }
  return valor.trim();
}

// Aceita número ou texto ("8.50"), positivo e com até 2 casas decimais
function preco(valor) {
  const n = typeof valor === 'string' && /^\d+(\.\d{1,2})?$/.test(valor) ? Number(valor) : valor;
  const valido =
    typeof n === 'number' && n > 0 && n < 100000000 &&
    Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
  if (!valido) throw new ErroHttp(400, 'preco deve ser um número positivo com até 2 casas');
  return n;
}

// Em edições: campo não enviado vira null e o COALESCE mantém o valor atual
function opcional(valor, validar) {
  return valor === undefined ? null : validar(valor);
}

function exigirAlgumCampo(valores) {
  if (valores.every((v) => v === null)) throw new ErroHttp(400, 'Nenhum campo para atualizar');
}

const COLUNAS_FEIRA = "id, nome, local, dia_semana, to_char(horario_corte, 'HH24:MI') AS horario_corte";
const COLUNAS_BANCA = 'id, feira_id, feirante_id, nome, historia, origem';
const COLUNAS_PRODUTO =
  'id, banca_id, categoria_id, nome, preco::float8 AS preco, unidade, estoque, ativo';

// ---------- Donos (usadas aqui e por outros módulos) ----------

// Banca do feirante logado (cada feirante tem uma banca)
async function buscarBancaDoFeirante(feiranteId) {
  const [banca] = await consultar(
    `SELECT ${COLUNAS_BANCA} FROM banca WHERE feirante_id = $1 ORDER BY id LIMIT 1`,
    [feiranteId]
  );
  if (!banca) throw new ErroHttp(404, 'Você não tem banca cadastrada');
  return banca;
}

// Garante que a banca existe e pertence ao feirante logado
async function conferirDono(bancaId, feiranteId) {
  const [banca] = await consultar('SELECT feirante_id FROM banca WHERE id = $1', [bancaId]);
  if (!banca) throw new ErroHttp(404, 'Banca não encontrada');
  if (banca.feirante_id !== feiranteId) throw new ErroHttp(403, 'Esta banca não é sua');
}

// Lança 404 se o produto não existe e 403 se não for da banca do feirante
async function verificarDonoDoProduto(produtoId, feiranteId) {
  const [produto] = await consultar('SELECT banca_id FROM produto WHERE id = $1', [produtoId]);
  if (!produto) throw new ErroHttp(404, 'Produto não encontrado');
  await conferirDono(produto.banca_id, feiranteId);
  return true;
}

// ---------- Feiras ----------

function listarFeiras() {
  return consultar(`SELECT ${COLUNAS_FEIRA} FROM feira ORDER BY nome`);
}

// Só o admin chega aqui (ver routes). dia_semana: 0 = domingo ... 6 = sábado
async function criarFeira(dados = {}) {
  const horario = texto(dados.horario_corte, 'horario_corte');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(horario)) {
    throw new ErroHttp(400, 'horario_corte deve estar no formato HH:MM');
  }
  const dia = inteiro(dados.dia_semana, 'dia_semana', 0);
  if (dia > 6) throw new ErroHttp(400, 'dia_semana deve ser de 0 (domingo) a 6 (sábado)');
  const [feira] = await consultar(
    `INSERT INTO feira (nome, local, dia_semana, horario_corte) VALUES ($1, $2, $3, $4)
     RETURNING ${COLUNAS_FEIRA}`,
    [texto(dados.nome, 'nome'), texto(dados.local, 'local'), dia, horario]
  );
  return feira;
}

// ---------- Bancas ----------

async function listarBancasDaFeira(feiraId) {
  const id = inteiro(feiraId, 'id');
  const [feira] = await consultar('SELECT id FROM feira WHERE id = $1', [id]);
  if (!feira) throw new ErroHttp(404, 'Feira não encontrada');
  return consultar(
    `SELECT ${COLUNAS_BANCA} FROM banca WHERE feira_id = $1 ORDER BY nome`,
    [id]
  );
}

async function buscarBanca(bancaId) {
  const [banca] = await consultar(
    `SELECT ${COLUNAS_BANCA} FROM banca WHERE id = $1`,
    [inteiro(bancaId, 'id')]
  );
  if (!banca) throw new ErroHttp(404, 'Banca não encontrada');
  return banca;
}

// Só o admin chega aqui (ver routes)
async function criarBanca(dados = {}) {
  const feiranteId = inteiro(dados.feirante_id, 'feirante_id');
  const [usuario] = await consultar('SELECT perfil FROM usuario WHERE id = $1', [feiranteId]);
  if (!usuario || usuario.perfil !== 'feirante') {
    throw new ErroHttp(400, 'feirante_id deve ser de um usuário com perfil feirante');
  }
  const [banca] = await consultar(
    `INSERT INTO banca (feira_id, feirante_id, nome, historia, origem)
     VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUNAS_BANCA}`,
    [
      inteiro(dados.feira_id, 'feira_id'),
      feiranteId,
      texto(dados.nome, 'nome'),
      opcional(dados.historia, (v) => texto(v, 'historia')),
      opcional(dados.origem, (v) => texto(v, 'origem')),
    ]
  );
  return banca;
}

// Feirante edita só a própria banca (403 se não for dono)
async function atualizarBanca(bancaId, feiranteId, dados = {}) {
  const id = inteiro(bancaId, 'id');
  await conferirDono(id, feiranteId);
  const valores = ['nome', 'historia', 'origem'].map((campo) =>
    opcional(dados[campo], (v) => texto(v, campo))
  );
  exigirAlgumCampo(valores);
  const [banca] = await consultar(
    `UPDATE banca SET nome = COALESCE($1, nome), historia = COALESCE($2, historia),
       origem = COALESCE($3, origem)
     WHERE id = $4 RETURNING ${COLUNAS_BANCA}`,
    [...valores, id]
  );
  return banca;
}

// ---------- Categorias ----------

function listarCategorias() {
  return consultar('SELECT id, nome FROM categoria ORDER BY nome');
}

// ---------- Produtos ----------

// Lista só produtos ativos e com estoque. Filtros opcionais: banca, categoria, busca
async function listarProdutos(filtros = {}) {
  const condicoes = ['ativo = TRUE', 'estoque > 0'];
  const params = [];
  // O texto do usuário vai só em params; no SQL entra apenas o número do parâmetro
  const filtrar = (condicao, valor) => {
    params.push(valor);
    condicoes.push(`${condicao} $${params.length}`);
  };
  if (filtros.banca) filtrar('banca_id =', inteiro(filtros.banca, 'banca'));
  if (filtros.categoria) filtrar('categoria_id =', inteiro(filtros.categoria, 'categoria'));
  if (filtros.busca) {
    const termo = texto(String(filtros.busca), 'busca').replace(/[\\%_]/g, '\\$&');
    filtrar('nome ILIKE', `%${termo}%`);
  }
  return consultar(
    `SELECT ${COLUNAS_PRODUTO} FROM produto WHERE ${condicoes.join(' AND ')} ORDER BY nome`,
    params
  );
}

async function buscarProduto(produtoId) {
  const [produto] = await consultar(
    `SELECT ${COLUNAS_PRODUTO} FROM produto WHERE id = $1 AND ativo = TRUE`,
    [inteiro(produtoId, 'id')]
  );
  if (!produto) throw new ErroHttp(404, 'Produto não encontrado');
  return produto;
}

// Cria na banca do feirante logado; banca_id é opcional, mas se vier tem que ser dele
async function criarProduto(feiranteId, dados = {}) {
  let bancaId;
  if (dados.banca_id === undefined) {
    bancaId = (await buscarBancaDoFeirante(feiranteId)).id;
  } else {
    bancaId = inteiro(dados.banca_id, 'banca_id');
    await conferirDono(bancaId, feiranteId);
  }
  const [produto] = await consultar(
    `INSERT INTO produto (banca_id, categoria_id, nome, preco, unidade, estoque)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COLUNAS_PRODUTO}`,
    [
      bancaId,
      inteiro(dados.categoria_id, 'categoria_id'),
      texto(dados.nome, 'nome'),
      preco(dados.preco),
      texto(dados.unidade, 'unidade'),
      inteiro(dados.estoque, 'estoque', 0),
    ]
  );
  return produto;
}

// Conforme o contrato, só preco, estoque e ativo podem ser editados
async function atualizarProduto(produtoId, feiranteId, dados = {}) {
  const id = inteiro(produtoId, 'id');
  await verificarDonoDoProduto(id, feiranteId);
  const valores = [
    opcional(dados.preco, preco),
    opcional(dados.estoque, (v) => inteiro(v, 'estoque', 0)),
    opcional(dados.ativo, (v) => {
      if (typeof v !== 'boolean') throw new ErroHttp(400, 'ativo deve ser true ou false');
      return v;
    }),
  ];
  exigirAlgumCampo(valores);
  const [produto] = await consultar(
    `UPDATE produto SET preco = COALESCE($1, preco), estoque = COALESCE($2, estoque),
       ativo = COALESCE($3, ativo)
     WHERE id = $4 RETURNING ${COLUNAS_PRODUTO}`,
    [...valores, id]
  );
  return produto;
}

// Não apaga: pedidos antigos podem apontar para o produto
async function desativarProduto(produtoId, feiranteId) {
  const id = inteiro(produtoId, 'id');
  await verificarDonoDoProduto(id, feiranteId);
  await consultar('UPDATE produto SET ativo = FALSE WHERE id = $1', [id]);
}

module.exports = {
  listarFeiras,
  criarFeira,
  listarBancasDaFeira,
  buscarBanca,
  criarBanca,
  atualizarBanca,
  buscarBancaDoFeirante,
  listarCategorias,
  listarProdutos,
  buscarProduto,
  criarProduto,
  atualizarProduto,
  desativarProduto,
  verificarDonoDoProduto,
};
