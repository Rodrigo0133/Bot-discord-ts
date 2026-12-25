import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { adicionarCenouras, abrirColheitas } from '../src/db/colheitas';

const Plantacao = mongoose.model('PlantacaoNatal') as any;

test('adicionarCenouras usa uma escrita limitada pelo saldo seguro', async t => {
  let chamada: unknown[] = [];
  t.mock.method(Plantacao, 'updateOne', async (...args: unknown[]) => {
    chamada = args;
    return { modifiedCount: 1 };
  });

  assert.equal(await adicionarCenouras('canal', 'membro', 500), true);
  const [filtro, pipeline, opcoes] = chamada as any[];
  assert.equal(filtro._id, 'canal');
  assert.ok(filtro.$expr);
  assert.ok(pipeline[0].$set['saldos.membro']);
  assert.ok(pipeline[0].$set['totalGanho.membro']);
  assert.equal(opcoes.updatePipeline, true);
});

test('colher credita uma única vez e aplica o boost guardado', async t => {
  let chamada: unknown[] = [];
  t.mock.method(Plantacao, 'findOneAndUpdate', async (...args: unknown[]) => {
    chamada = args;
    return { boostsCenouras: new Map([['membro', true]]) };
  });

  assert.equal(await abrirColheitas('canal').colher('mensagem', 'membro', 101), 121);
  const [filtro, pipeline, opcoes] = chamada as any[];
  assert.equal(filtro._id, 'canal');
  assert.equal(filtro.aberta, 'mensagem');
  assert.deepEqual(filtro.recolheram, { $size: 0 });
  assert.ok(filtro.$expr);
  assert.ok(pipeline[0].$set['saldos.membro']);
  assert.deepEqual(pipeline[0].$set.recolheram, ['membro']);
  assert.equal(opcoes.updatePipeline, true);
});

test('colher distingue colheita repetida, encerrada e limite atingido', async t => {
  for (const [descricao, documento, esperado] of [
    ['repetida', { recolheram: ['membro'] }, 'repetida'],
    ['outro vencedor', { recolheram: ['outro'] }, 'encerrada'],
    ['encerrada', null, 'encerrada'],
    ['limite', { recolheram: [] }, 'limite'],
  ] as const) {
    await t.test(descricao, async t => {
      t.mock.method(Plantacao, 'findOneAndUpdate', async () => null);
      t.mock.method(Plantacao, 'findOne', () => ({ lean: async () => documento }));
      assert.equal(await abrirColheitas('canal').colher('mensagem', 'membro', 100), esperado);
    });
  }
});

test('abrir a colheita seguinte preserva o vencedor da anterior e limpa a disputa', async t => {
  t.mock.method(Plantacao, 'findOneAndUpdate', (_filtro: unknown, update: any, opcoes: any) => {
    assert.deepEqual(update.$set, { aberta: 'nova', recolheram: [] });
    assert.equal(opcoes.projection.recolheram, 1);
    return { lean: async () => ({ aberta: 'antiga', recolheram: ['123'] }) };
  });
  assert.deepEqual(await abrirColheitas('canal').abrir('nova'), { mensagem: 'antiga', vencedor: '123' });
});

test('colher propaga falhas da base de dados para o handler responder', async t => {
  const erro = new Error('MongoDB indisponível');
  t.mock.method(Plantacao, 'findOneAndUpdate', async () => { throw erro; });
  await assert.rejects(abrirColheitas('canal').colher('mensagem', 'membro', 100), erro);
});
