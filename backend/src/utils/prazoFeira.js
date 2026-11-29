// Prazo de pedidos de uma feira. Dono: Vinícius
// Regra: o pedido vale para a próxima feira (a data de hoje conta, se for o dia dela) e
// só é aceito até o horario_corte do dia ANTERIOR à feira. Depois disso, o checkout devolve 409.
// Os horários são os do fuso da feira (padrão: America/Maceio), não os do servidor.

const DIA_MS = 24 * 60 * 60 * 1000;

function fusoPadrao() {
  return process.env.FUSO_HORARIO || 'America/Maceio';
}

// Data e hora de "agora" no fuso da feira
function partesLocais(agora, fuso) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(agora);
  const p = Object.fromEntries(partes.map((x) => [x.type, x.value]));
  return { ano: +p.year, mes: +p.month, dia: +p.day, hora: +p.hour, minuto: +p.minute };
}

const dois = (n) => String(n).padStart(2, '0');

// diaSemana: 0 = domingo ... 6 = sábado; horarioCorte: 'HH:MM' ou 'HH:MM:SS'
// Devolve { dataFeira: 'AAAA-MM-DD', limite: 'dd/mm às HH:MM', encerrado: boolean }
function proximaFeira(diaSemana, horarioCorte, agora = new Date(), fuso = fusoPadrao()) {
  const l = partesLocais(agora, fuso);
  // Trabalha com datas "ingênuas" em UTC, que representam o horário local da feira
  const agoraLocal = Date.UTC(l.ano, l.mes - 1, l.dia, l.hora, l.minuto);
  let dataFeira = Date.UTC(l.ano, l.mes - 1, l.dia);
  while (new Date(dataFeira).getUTCDay() !== diaSemana) dataFeira += DIA_MS;

  const [h, m] = String(horarioCorte).split(':').map(Number);
  const limite = dataFeira - DIA_MS + (h * 60 + m) * 60 * 1000;
  const lim = new Date(limite);
  const d = new Date(dataFeira);
  return {
    dataFeira: `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}-${dois(d.getUTCDate())}`,
    limite: `${dois(lim.getUTCDate())}/${dois(lim.getUTCMonth() + 1)} às ${dois(lim.getUTCHours())}:${dois(lim.getUTCMinutes())}`,
    encerrado: agoraLocal >= limite,
  };
}

module.exports = { proximaFeira };
