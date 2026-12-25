import assert from 'node:assert/strict';
import test from 'node:test';
import { ChannelType, MessageFlags, type ButtonInteraction } from 'discord.js';
import mongoose from 'mongoose';
import { criarPlantacao } from '../src/buttons/plantacao';

const Plantacao = mongoose.model('PlantacaoNatal');

function simularClique() {
  const respostas: string[] = [];
  const edicoes: string[] = [];
  const interacao = {
    id: 'clique',
    message: { id: 'mensagem' },
    user: { id: 'membro' },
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
  return { interacao, respostas, edicoes };
}

test('colheita rápida envia o resultado privado sem depender de editReply', async t => {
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
