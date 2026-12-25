import assert from 'node:assert/strict';
import test from 'node:test';
import { diaDoEvento } from '../src/dia-evento';
import {
  comandoDaEconomia,
  dividirTempoDiario,
  missoes,
  missaoDoMembro,
} from '../src/missoes-diarias';

test('o dia do evento muda às 08:00 em Lisboa', () => {
  assert.equal(diaDoEvento(new Date('2026-12-25T07:59:59Z')), '2026-12-24');
  assert.equal(diaDoEvento(new Date('2026-12-25T08:00:00Z')), '2026-12-25');
});

test('atribui sempre a mesma missão ao mesmo membro e dia', () => {
  const primeira = missaoDoMembro('12345678901234567', '2026-12-25');
  assert.equal(missaoDoMembro('12345678901234567', '2026-12-25'), primeira);
  assert.ok(Object.hasOwn(missoes, primeira));
  assert.ok(Object.keys(missoes).includes(primeira));
});

test('reconhece apenas mensagens válidas do webhook de economia', () => {
  assert.deepEqual(comandoDaEconomia('**User:** <@12345678901234567>\n**Reason:** work command'), {
    membro: '12345678901234567',
    comando: 'work',
  });
  assert.equal(comandoDaEconomia('**User:** <@12345678901234567>\n**Reason:** hack command'), null);
  assert.equal(comandoDaEconomia('**User:** <@abc>\n**Reason:** work command'), null);
  assert.equal(comandoDaEconomia('texto qualquer'), null);
});

test('divide o tempo de voz no limite diário das 08:00', () => {
  const inicio = Date.parse('2026-12-25T07:59:30Z');
  const fim = Date.parse('2026-12-25T08:00:30Z');
  assert.deepEqual(dividirTempoDiario(inicio, fim), [
    { dia: '2026-12-24', inicio, fim: Date.parse('2026-12-25T08:00:00Z') },
    { dia: '2026-12-25', inicio: Date.parse('2026-12-25T08:00:00Z'), fim },
  ]);
});

test('mantém num único intervalo o tempo dentro do mesmo dia', () => {
  const inicio = Date.parse('2026-12-25T10:00:00Z');
  const fim = Date.parse('2026-12-25T10:30:00Z');
  assert.deepEqual(dividirTempoDiario(inicio, fim), [{ dia: '2026-12-25', inicio, fim }]);
});
