// Feiras, bancas, categorias e produtos. Dono: Raoni
// TODO (Raoni): implementar cada função com SQL parametrizado ($1, $2...).
const { query } = require('../../config/db');
const ErroHttp = require('../../utils/ErroHttp');
const naoImplementado = require('../../utils/naoImplementado');

async function listarFeiras() { return naoImplementado('listarFeiras'); }
async function criarFeira(dados) { return naoImplementado('criarFeira'); }
async function listarBancasDaFeira(feiraId) { return naoImplementado('listarBancasDaFeira'); }
async function buscarBanca(id) { return naoImplementado('buscarBanca'); }
async function criarBanca(dados) { return naoImplementado('criarBanca'); }
async function atualizarBanca(id, feiranteId, dados) { return naoImplementado('atualizarBanca'); } // 403 se não for dono
async function buscarBancaDoFeirante(feiranteId) { return naoImplementado('buscarBancaDoFeirante'); } // usada por outros módulos
async function listarCategorias() { return naoImplementado('listarCategorias'); }
async function listarProdutos({ banca, categoria, busca }) { return naoImplementado('listarProdutos'); } // só ativos e com estoque
async function buscarProduto(id) { return naoImplementado('buscarProduto'); }
async function criarProduto(feiranteId, dados) { return naoImplementado('criarProduto'); }
async function atualizarProduto(id, feiranteId, dados) { return naoImplementado('atualizarProduto'); }
async function desativarProduto(id, feiranteId) { return naoImplementado('desativarProduto'); } // ativo = false
async function verificarDonoDoProduto(produtoId, feiranteId) { return naoImplementado('verificarDonoDoProduto'); }

module.exports = {
  listarFeiras, criarFeira, listarBancasDaFeira, buscarBanca, criarBanca, atualizarBanca,
  buscarBancaDoFeirante, listarCategorias, listarProdutos, buscarProduto, criarProduto,
  atualizarProduto, desativarProduto, verificarDonoDoProduto,
};
