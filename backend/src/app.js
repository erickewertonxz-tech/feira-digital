// Monta o Express e registra os routers. Dono: Erick
// Quando um módulo ficar pronto, ele já está registrado aqui; ninguém precisa mexer.
const express = require('express');
const cors = require('cors');
const { rotaNaoEncontrada, tratarErros } = require('./middlewares/erros');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/saude', (req, res) => res.json({ ok: true }));

app.use('/api/auth', require('./modulos/auth/auth.routes'));
app.use('/api', require('./modulos/auth/usuarios.routes'));
app.use('/api', require('./modulos/catalogo/catalogo.routes'));
app.use('/api', require('./modulos/pedidos/pedidos.routes'));
app.use('/api', require('./modulos/hub/hub.routes'));

app.use(rotaNaoEncontrada);
app.use(tratarErros);

module.exports = app;
