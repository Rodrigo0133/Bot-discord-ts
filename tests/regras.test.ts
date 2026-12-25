import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calcularCenourasComBoost,
  quantidadeCenourasValida,
  temCargoAutorizado,
} from '../src/regras';

test('autoriza os dois cargos configurados para /add-carrots', () => {
  assert.equal(temCargoAutorizado(['1057024650837753939']), true);
  assert.equal(temCargoAutorizado(['1542627361550508132']), true);
  assert.equal(temCargoAutorizado(['111111111111111111']), false);
  assert.equal(temCargoAutorizado([]), false);
});

test('aceita apenas quantidades inteiras positivas e seguras', () => {
  assert.equal(quantidadeCenourasValida(1), true);
  assert.equal(quantidadeCenourasValida(Number.MAX_SAFE_INTEGER), true);
  for (const quantidade of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, Infinity, NaN]) {
    assert.equal(quantidadeCenourasValida(quantidade), false);
  }
});

test('aplica boost de 20% com arredondamento para baixo', () => {
  assert.equal(calcularCenourasComBoost(100, false), 100);
  assert.equal(calcularCenourasComBoost(100, true), 120);
  assert.equal(calcularCenourasComBoost(101, true), 121);
  assert.equal(calcularCenourasComBoost(999, true), 1198);
});
