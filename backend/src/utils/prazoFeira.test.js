// Testes de utils/prazoFeira.js. Rode na pasta backend com: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const { proximaFeira } = require('./prazoFeira');

// Feira no sábado (6), corte às 18:00 da sexta. Fuso de Maceió (UTC-3, sem horário de verão).
const SABADO = 6;
const em = (iso) => new Date(iso); // as datas abaixo estão em UTC

test('segunda-feira: pedido aberto para o sábado seguinte', () => {
  const r = proximaFeira(SABADO, '18:00:00', em('2026-11-30T15:00:00Z')); // seg 12:00 local
  assert.equal(r.dataFeira, '2026-12-05');
  assert.equal(r.encerrado, false);
  assert.equal(r.limite, '04/12 às 18:00');
});

test('sexta às 17:59 ainda aceita; às 18:00 encerra', () => {
  assert.equal(proximaFeira(SABADO, '18:00', em('2026-12-04T20:59:00Z')).encerrado, false); // 17:59 local
  assert.equal(proximaFeira(SABADO, '18:00', em('2026-12-04T21:00:00Z')).encerrado, true); // 18:00 local
});

test('no dia da feira o pedido já está encerrado', () => {
  const r = proximaFeira(SABADO, '18:00', em('2026-11-28T15:00:00Z')); // sábado 12:00 local
  assert.equal(r.dataFeira, '2026-11-28');
  assert.equal(r.encerrado, true);
});

test('depois da feira abre o ciclo da semana seguinte', () => {
  const r = proximaFeira(SABADO, '18:00', em('2026-11-29T15:00:00Z')); // domingo
  assert.equal(r.dataFeira, '2026-12-05');
  assert.equal(r.encerrado, false);
});

test('usa o fuso da feira, não o do servidor', () => {
  // 21:30 UTC de sexta = 18:30 em Maceió (já passou do corte), mas ainda é "antes" em UTC
  assert.equal(proximaFeira(SABADO, '18:00', em('2026-12-04T21:30:00Z')).encerrado, true);
});

const { limiteDaFeira } = require('./prazoFeira');

test('limiteDaFeira usa a data da feira do pedido (para cancelamento)', () => {
  // Feira em 05/12 (sábado): o corte é sexta 04/12 às 18:00
  assert.equal(limiteDaFeira('2026-12-05', '18:00:00', em('2026-12-04T20:59:00Z')).encerrado, false);
  assert.equal(limiteDaFeira('2026-12-05', '18:00:00', em('2026-12-04T21:00:00Z')).encerrado, true);
  assert.equal(limiteDaFeira('2026-12-05', '18:00', em('2026-12-01T15:00:00Z')).limite, '04/12 às 18:00');
});
