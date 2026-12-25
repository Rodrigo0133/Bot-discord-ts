import assert from 'node:assert/strict';
import test from 'node:test';
import { ChannelType, MessageFlags, type ButtonInteraction } from 'discord.js';
import mongoose from 'mongoose';
import { criarPlantacao } from '../src/buttons/plantacao';

const Plantacao = mongoose.model('PlantacaoNatal');

function simularClique(membro = 'membro') {
  const publicas: unknown[] = [];
  const respostas: string[] = [];
  const edicoes: string[] = [];
  const interacao = {
    id: 'clique',
    message: { id: 'mensagem', async edit(dados: unknown) { publicas.push(dados); } },
    user: { id: membro },
    inCachedGuild: () => true,
    channel: { type: ChannelType.GuildText },
    member: { roles: { cache: { has: () => true } } },
    async deferReply() { respostas.push('a pensar'); },
    async reply({ content, flags }: { content: string; flags: number }) {
      assert.equal(flags, MessageFlags.Ephemeral);
      respostas.push(content);
    },
    async editReply(content: string) { edicoes.push(content); },
  } as unknown as ButtonInteraction;
  return { interacao, respostas, edicoes, publicas };
}

test('dois participantes em simultâneo recebem um único prémio e só o vencedor altera a mensagem', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const vencedores: string[] = [];
  t.mock.method(Plantacao, 'findOneAndUpdate', async (filtro: any, pipeline: any) => {
    assert.deepEqual(filtro.recolheram, { $size: 0 });
    if (vencedores.length) return null;
    vencedores.push(...pipeline[0].$set.recolheram);
    return {};
  });
  t.mock.method(Plantacao, 'findOne', () => ({ lean: async () => ({ recolheram: vencedores }) }));
  const primeiro = simularClique('123');
  const segundo = simularClique('456');
  const plantacao = criarPlantacao();
  await Promise.all([plantacao.colher(primeiro.interacao), plantacao.colher(segundo.interacao)]);
  assert.deepEqual(vencedores, ['123']);
  assert.match(primeiro.respostas[0], /^Colheste/);
  assert.equal(segundo.respostas[0], 'Esta colheita já terminou.');
  for (let segundos = 10; segundos > 0; segundos--) {
    assert.equal(primeiro.publicas.length, 11 - segundos);
    assert.deepEqual(primeiro.publicas.at(-1), {
      content: `🥕 A colher cenouras… **${segundos} s**`,
      components: [], embeds: [],
    });
    t.mock.timers.tick(1000);
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.equal(primeiro.publicas.length, 11);
  assert.deepEqual(primeiro.publicas.at(-1), {
    content: 'Esta colheita terminou. <@123> colheu as cenouras.',
    components: [], embeds: [], allowedMentions: { parse: [] },
  });
  assert.deepEqual(segundo.publicas, []);
});

test('colheita rápida envia o resultado privado sem depender de editReply', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.mock.method(Plantacao, 'findOneAndUpdate', async () => ({}));
  const { interacao, respostas, edicoes } = simularClique();
  await criarPlantacao().colher(interacao);
  assert.equal(respostas.length, 1);
  assert.match(respostas[0], /^Colheste \*\*\d+ cenouras/);
  assert.deepEqual(edicoes, []);
});

test('se o MongoDB falhar, responde em privado com uma indicação para consultar a Coleção', async t => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(Plantacao, 'findOneAndUpdate', async () => { throw new Error('indisponível'); });
  const { interacao, respostas } = simularClique();
  await criarPlantacao().colher(interacao);
  assert.match(respostas[0], /Não foi possível confirmar.*Coleção/);
});

test('colheita lenta deixa um aviso privado e não repete o crédito se a edição falhar', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pendente = Promise.withResolvers<object>();
  const escrita = t.mock.method(Plantacao, 'findOneAndUpdate', () => pendente.promise);
  const { interacao, respostas } = simularClique();
  const editar = t.mock.method(interacao, 'editReply', async () => { throw new Error('token inválido'); });
  t.mock.method(console, 'error', () => {});
  const fim = criarPlantacao().colher(interacao);
  t.mock.timers.tick(1000);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(respostas.length, 1);
  assert.match(respostas[0], /Coleção/);
  pendente.resolve({});
  await fim;
  assert.equal(editar.mock.callCount(), 1);
  assert.match(String(editar.mock.calls[0].arguments[0]), /^Colheste/);
  assert.equal(escrita.mock.callCount(), 1);
});
