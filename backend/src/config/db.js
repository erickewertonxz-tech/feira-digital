// Conexão com o PostgreSQL. Dono: Luis Alberto
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Executa uma consulta e devolve as linhas.  Ex.: const linhas = await query('SELECT * FROM feira WHERE id = $1', [id]);
async function query(texto, params = []) {
  const resultado = await pool.query(texto, params);
  return resultado.rows;
}

// Abre uma transação: BEGIN, callback(client), COMMIT; se der erro, ROLLBACK.
// Dentro do callback use client.query(...) (devolve { rows }).
async function transacao(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultado = await callback(client);
    await client.query('COMMIT');
    return resultado;
  } catch (erro) {
    await client.query('ROLLBACK');
    throw erro;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, transacao };
