import assert from 'node:assert/strict';
import test from 'node:test';
import { ChannelType, Collection, MessageFlags, type ButtonInteraction, type Client } from 'discord.js';
import mongoose from 'mongoose';
import { criarPlantacao } from '../src/buttons/plantacao';

const Plantacao = mongoose.model('PlantacaoNatal');
const emoji = '<:Cenoura_26:1566110505452703794>';
const processar = () => new Promise(resolve => setImmediate(resolve));

test('a abertura menciona só natal_26 e usa o emoji do servidor no botão', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(Plantacao, 'findOneAndUpdate', () => ({ lean: async () => null }));
  const cache = new Collection([
    ['123', { id: '123', name: 'Natal_26' }],
    ['456', { id: '456', name: 'natal_26_extra' }],
  ]);
  const send = t.mock.fn(async (_dados: any) => ({ id: 'nova' }));
  const canal = { type: ChannelType.GuildText, guild: { roles: { cache } }, send };
  await criarPlantacao().iniciar({ channels: { fetch: async () => canal } } as unknown as Client<true>);
  const dados = send.mock.calls[0].arguments[0];
  assert.equal(dados.content, '<@&123>');
  assert.deepEqual(dados.allowedMentions, { parse: [], roles: ['123'] });
  assert.equal(dados.components[0].toJSON().components[0].emoji.id, '1566110505452703794');
});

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
  const fim = Promise.all([plantacao.colher(primeiro.interacao), plantacao.colher(segundo.interacao)]);
  await processar();
  assert.deepEqual(vencedores, ['123']);
  assert.equal(segundo.respostas[0], 'Esta colheita já terminou.');
  for (let segundos = 10; segundos > 0; segundos--) {
    assert.equal(primeiro.publicas.length, 11 - segundos);
    assert.deepEqual(primeiro.publicas.at(-1), {
      content: `${emoji} A colher cenouras… **${segundos} s**`,
      components: [], embeds: [], allowedMentions: { parse: [] },
    });
    assert.deepEqual(primeiro.edicoes, []);
    t.mock.timers.tick(1000);
    await processar();
  }
  await fim;
  assert.match(primeiro.respostas[0], /A colher cenouras/);
  assert.doesNotMatch(primeiro.respostas[0], /Colheste/);
  assert.match(primeiro.edicoes[0], /^Colheste \*\*\d+ cenouras/);
  assert.ok(primeiro.edicoes[0].endsWith(emoji));
  assert.equal(primeiro.publicas.length, 11);
  assert.deepEqual(primeiro.publicas.at(-1), {
    content: 'Esta colheita terminou. <@123> colheu as cenouras.',
    components: [], embeds: [], allowedMentions: { parse: [] },
  });
  assert.deepEqual(segundo.publicas, []);
});

test('a falha da contagem pública não revela a recompensa antes dos dez segundos', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.mock.method(Plantacao, 'findOneAndUpdate', async () => ({}));
  const { interacao, respostas, edicoes } = simularClique();
  t.mock.method(console, 'error', () => {});
  t.mock.method(interacao.message, 'edit', async () => { throw new Error('falha'); });
  const fim = criarPlantacao().colher(interacao);
  await processar();
  t.mock.timers.tick(9999);
  await processar();
  assert.equal(respostas.length, 1);
  assert.doesNotMatch(respostas[0], /Colheste/);
  assert.deepEqual(edicoes, []);
  t.mock.timers.tick(1);
  await fim;
  assert.match(edicoes[0], /^Colheste/);
});

test('se o MongoDB falhar, responde em privado com uma indicação para consultar a Coleção', async t => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(Plantacao, 'findOneAndUpdate', async () => { throw new Error('indisponível'); });
  const { interacao, respostas } = simularClique();
  await criarPlantacao().colher(interacao);
  assert.match(respostas[0], /Não foi possível confirmar.*Coleção/);
});

test('colheita lenta deixa um aviso privado e não repete o crédito se a edição falhar', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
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
  await processar();
  t.mock.timers.tick(10_000);
  await fim;
  assert.equal(editar.mock.callCount(), 1);
  assert.match(String(editar.mock.calls[0].arguments[0]), /^Colheste/);
  assert.equal(escrita.mock.callCount(), 1);
});
