// Testes de utils/calculos.js. Rode na pasta backend com: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const c = require('./calculos');

test('arredondar usa 2 casas e evita erro de ponto flutuante', () => {
  assert.equal(c.arredondar(1.005), 1.01);
  assert.equal(c.arredondar(0.1 + 0.2), 0.3);
  assert.equal(c.arredondar('8'), 8);
  assert.throws(() => c.arredondar('abc'));
});

test('calcularSubtotal soma os itens e ignora em_falta', () => {
  const itens = [
    { quantidade: 2, preco_unitario: '3.75', status: 'ok' },
    { quantidade: 1, preco_unitario: 9, status: 'ok' },
    { quantidade: 5, preco_unitario: 100, status: 'em_falta' },
  ];
  assert.equal(c.calcularSubtotal(itens), 16.5);
  assert.equal(c.calcularSubtotal([]), 0);
  assert.equal(c.calcularSubtotal([{ quantidade: 3, preco_unitario: 0.1 }]), 0.3);
});

test('calcularSubtotal rejeita quantidade inválida', () => {
  assert.throws(() => c.calcularSubtotal([{ quantidade: 0, preco_unitario: 1 }]));
  assert.throws(() => c.calcularSubtotal([{ quantidade: 1.5, preco_unitario: 1 }]));
});

test('calcularComissao usa COMISSAO_PERCENTUAL', () => {
  process.env.COMISSAO_PERCENTUAL = '10';
  assert.equal(c.calcularComissao(16.5), 1.65);
  assert.equal(c.calcularComissao(0), 0);
  process.env.COMISSAO_PERCENTUAL = '7.5';
  assert.equal(c.calcularComissao(10), 0.75);
  delete process.env.COMISSAO_PERCENTUAL;
  assert.throws(() => c.calcularComissao(10));
});

test('calcularTotal soma os subtotais e a taxa única', () => {
  assert.equal(c.calcularTotal([16.5, 20], 8), 44.5);
  assert.equal(c.calcularTotal([0.1, 0.2], 0), 0.3);
  process.env.TAXA_ENTREGA = '8.00';
  assert.equal(c.calcularTotal([10]), 18);
  delete process.env.TAXA_ENTREGA;
  assert.throws(() => c.calcularTotal([10]));
});
