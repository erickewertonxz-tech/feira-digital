// Regras de usuários, login e endereços. Dono: Luis Alberto
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../../config/db');
const ErroHttp = require('../../utils/ErroHttp');

const PERFIS_ADMIN = ['feirante', 'hub', 'entregador'];

function gerarToken({ id, perfil }) {
  return jwt.sign({ id, perfil }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRA || '8h' });
}

function validarCadastro({ nome, email, senha }) {
  if (!nome || !email || !email.includes('@') || !senha || senha.length < 6) {
    throw new ErroHttp(400, 'Informe nome, e-mail válido e senha com pelo menos 6 caracteres');
  }
}

async function criar({ nome, email, senha, telefone, perfil }) {
  validarCadastro({ nome, email, senha });
  const existente = await query('SELECT id FROM usuario WHERE email = $1', [email]);
  if (existente.length > 0) throw new ErroHttp(409, 'E-mail já cadastrado');
  const hash = await bcrypt.hash(senha, 10);
  const linhas = await query(
    `INSERT INTO usuario (nome, email, senha_hash, telefone, perfil)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, nome, email, telefone, perfil`,
    [nome, email, hash, telefone || null, perfil]
  );
  return linhas[0];
}

async function cadastrar(dados) {
  return criar({ ...dados, perfil: 'cliente' });
}

async function criarUsuarioAdmin(dados) {
  if (!PERFIS_ADMIN.includes(dados.perfil)) throw new ErroHttp(400, 'Perfil inválido');
  return criar(dados);
}

async function login({ email, senha }) {
  const linhas = await query('SELECT * FROM usuario WHERE email = $1', [email]);
  const usuario = linhas[0];
  if (!usuario || !(await bcrypt.compare(senha || '', usuario.senha_hash))) {
    throw new ErroHttp(401, 'E-mail ou senha incorretos');
  }
  const token = gerarToken(usuario);
  return {
    token,
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil },
  };
}

async function buscarPorId(id) {
  const linhas = await query('SELECT id, nome, email, telefone, perfil FROM usuario WHERE id = $1', [id]);
  if (!linhas[0]) throw new ErroHttp(404, 'Usuário não encontrado');
  return linhas[0];
}

async function atualizarPerfil(id, { nome, telefone }) {
  const linhas = await query(
    `UPDATE usuario SET nome = COALESCE($2, nome), telefone = COALESCE($3, telefone)
     WHERE id = $1 RETURNING id, nome, email, telefone, perfil`,
    [id, nome || null, telefone || null]
  );
  return linhas[0];
}

async function listarEnderecos(usuarioId) {
  return query('SELECT * FROM endereco WHERE usuario_id = $1 ORDER BY id', [usuarioId]);
}

async function criarEndereco(usuarioId, { rua, numero, bairro, cidade, complemento }) {
  if (!rua || !numero || !bairro || !cidade) throw new ErroHttp(400, 'Informe rua, número, bairro e cidade');
  const linhas = await query(
    `INSERT INTO endereco (usuario_id, rua, numero, bairro, cidade, complemento)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [usuarioId, rua, numero, bairro, cidade, complemento || null]
  );
  return linhas[0];
}

async function removerEndereco(usuarioId, enderecoId) {
  const linhas = await query('DELETE FROM endereco WHERE id = $1 AND usuario_id = $2 RETURNING id', [enderecoId, usuarioId]);
  if (!linhas[0]) throw new ErroHttp(404, 'Endereço não encontrado');
}

module.exports = {
  cadastrar, login, gerarToken, buscarPorId, atualizarPerfil, criarUsuarioAdmin,
  listarEnderecos, criarEndereco, removerEndereco,
};
