// Sobe o servidor. Dono: Erick
require('dotenv').config();
const app = require('./app');

const porta = process.env.PORTA || 3000;
app.listen(porta, () => console.log(`API rodando na porta ${porta}`));
