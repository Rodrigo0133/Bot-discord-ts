import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';
import { ButtonStyle, ChannelType, Collection, ComponentType, MessageFlags, type ButtonInteraction, type Client } from 'discord.js';
import mongoose from 'mongoose';
import { criarPainel, publicarPainel } from '../src/painel';
import { responderAoBotao } from '../src/buttons/painel';
import { canalPlantacao } from '../src/buttons/plantacao';
import { botaoEscreverCarta, botaoRetomarCarta } from '../src/buttons/carta';

test('o arranque reutiliza o painel do bot no canal de Natal', async t => {
  t.mock.method(console, 'log', () => {});
  const edit = t.mock.fn(async () => ({ url: 'painel' }));
  const anterior = {
    author: { id: 'bot' }, edit,
    components: [{ type: ComponentType.Container, components: [{
      type: ComponentType.Section, accessory: { type: ComponentType.Button, customId: 'lcnxmas26:entrar' },
    }] }],
  };
  const canal = {
    type: ChannelType.GuildText, guildId: '123', guild: { id: '123' },
    messages: { fetch: async () => new Collection([['mensagem', anterior]]) },
  };
  const cliente = {
    user: { id: 'bot' },
    channels: { fetch: async (id: string) => {
      assert.equal(id, '1569122754605744208');
      return canal;
    } },
  } as unknown as Client<true>;
  await publicarPainel(cliente);
  assert.equal(edit.mock.callCount(), 1);
});

function clique(customId: string) {
  const respostas: string[] = [];
  const edicoes: any[] = [];
  const interacao = {
    customId, guildId: '123', user: { id: '456' },
    inCachedGuild: () => true,
    member: { id: '456', roles: { cache: { has: () => true } } },
    async deferReply({ flags }: { flags: number }) {
      assert.equal(flags, MessageFlags.Ephemeral);
      respostas.push('adiada');
    },
    async reply({ flags }: { flags: number }) {
      assert.ok(flags & MessageFlags.Ephemeral);
      respostas.push('direta');
    },
    async showModal(modal: any) { respostas.push(modal.toJSON().custom_id); },
    async editReply(dados: unknown) { edicoes.push(dados); },
  } as unknown as ButtonInteraction;
  return { interacao, respostas, edicoes };
}

test('os oito botões publicados têm destino e cada interação é reconhecida de imediato', async t => {
  t.mock.method(mongoose.model('PlantacaoNatal'), 'findById', async () => null);
  t.mock.method(mongoose.model('CartaPaiNatal'), 'findById', () => ({ lean: async () => null }));
  const painel = criarPainel('123').components[0].toJSON();
  const secoes = painel.components.filter(c => c.type === ComponentType.Section);
  assert.equal(secoes.length, 8);
  for (const { accessory: botao } of secoes) {
    assert.equal(botao.type, ComponentType.Button);
    if (botao.style === ButtonStyle.Link) {
      assert.equal(botao.url, `https://discord.com/channels/123/${canalPlantacao}`);
      assert.equal(botao.emoji?.id, '1566110505452703794');
      continue;
    }
    const { interacao, respostas, edicoes } = clique(botao.custom_id);
    const fim = responderAoBotao(interacao);
    assert.equal(respostas.length, 1, botao.custom_id);
    await fim;
    assert.equal(respostas.length, 1);
    if (botao.custom_id === 'lcnxmas26:converter') assert.equal(respostas[0], 'lcnxmas26:converter:formulario');
    if (botao.custom_id === 'lcnxmas26:carta') assert.equal(respostas[0], 'adiada');
    if (respostas[0] === 'adiada') assert.equal(edicoes.length, 1);
    if (botao.custom_id === 'lcnxmas26:rena') {
      assert.equal(botao.emoji?.id, '1566110505452703794');
      const porcoes = edicoes[0].components[0].toJSON().components;
      assert.equal(porcoes.length, 4);
      for (const porcao of porcoes) assert.equal(porcao.emoji.id, '1566110505452703794');
      assert.ok(edicoes[0].embeds[0].fields[0].value.includes('<:Cenoura_26:1566110505452703794>'));
    }
  }
});

test('a Rena mostra a imagem original e reutiliza o anexo ao receber cenouras', async t => {
  const modelo = mongoose.model('PlantacaoNatal');
  t.mock.method(modelo, 'findById', async () => null);
  t.mock.method(modelo, 'updateOne', async () => ({ modifiedCount: 1 }));
  const painel = clique('lcnxmas26:rena');
  await responderAoBotao(painel.interacao);
  const abertura = painel.edicoes[0];
  assert.equal(abertura.embeds[0].image.url, 'attachment://Rena_LCN.png');
  assert.equal(abertura.files[0].name, 'Rena_LCN.png');
  await access(abertura.files[0].attachment);

  const alimentar = clique('lcnxmas26:rena:50');
  const anexo = { name: 'Rena_LCN.png', url: 'https://example.org/Rena_LCN.png' };
  Object.assign(alimentar.interacao, {
    message: { attachments: new Collection([['1', anexo]]) },
    deferUpdate: async () => {},
  });
  await responderAoBotao(alimentar.interacao);
  assert.equal(alimentar.edicoes[0].embeds[0].image.url, anexo.url);
  assert.deepEqual(alimentar.edicoes[0].files, []);
});

test('o botão Escrever Carta abre o formulário sem esperar pela base de dados', async () => {
  const { interacao, respostas } = clique(botaoEscreverCarta);
  const fim = responderAoBotao(interacao);
  assert.deepEqual(respostas, ['lcnxmas26:carta:formulario']);
  await fim;
});

test('uma carta já enviada permite consultar a entrega sem abrir outro formulário', async t => {
  t.mock.method(mongoose.model('CartaPaiNatal'), 'findById', () => ({ lean: async () => ({ estado: 'enviada' }) }));
  const painel = clique('lcnxmas26:carta');
  await responderAoBotao(painel.interacao);
  const botao = painel.edicoes[0].components[0].toJSON().components[0];
  assert.equal(botao.custom_id, botaoRetomarCarta);
  const verificar = clique(botao.custom_id);
  const fim = responderAoBotao(verificar.interacao);
  assert.deepEqual(verificar.respostas, ['adiada']);
  await fim;
  assert.match(verificar.edicoes[0], /Já enviaste/);
});

test('botões antigos recebem uma resposta privada em vez de expirar', async () => {
  for (const id of ['lcnxmas26:antigo', 'lcnxmas26:loja:antigo']) {
    const { interacao, respostas } = clique(id);
    await responderAoBotao(interacao);
    assert.deepEqual(respostas, ['direta']);
  }
});
