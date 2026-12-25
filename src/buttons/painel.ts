import { botaoEscreverCarta, botaoRetomarCarta, escreverCarta, verPainelCarta } from './carta';
import { cenoura, emojiCenoura } from '../cenoura';
import { canalPlantacao } from './plantacao';
import { verColecao } from './colecao';
import { abrirFormularioConversao } from './converter';
import { entrar } from './entrar';
import { comprarNaLoja, verLoja } from './loja';
import { verMissaoDiaria } from './missoes';
import { prefixoAlimentarRena, responderARena } from './rena';
import { ButtonStyle, MessageFlags, type ButtonInteraction } from 'discord.js';

export const opcoes = [
  { id: 'entrar', titulo: 'Participar', icone: '🗓️', descricao: 'Participa oficialmente no evento de Natal.', botao: 'Entrar', emoji: '🎄', estilo: ButtonStyle.Success },
  { id: 'plantacao', titulo: 'Plantação', icone: emojiCenoura, descricao: 'Visita a plantação e faz colheitas para conseguir cenouras.', botao: 'Ir!', emoji: cenoura, estilo: ButtonStyle.Danger },
  { id: 'colecao', titulo: 'Coleção', icone: '🧰', descricao: 'Vê quantas cenouras tens guardadas, os teus boosts e a tua posição no ranking.', botao: 'Ver!', emoji: '🔎', estilo: ButtonStyle.Danger },
  { id: 'loja', titulo: 'Loja', icone: '🏪', descricao: 'Troca cenouras por recursos, incluindo o cargo @LCN | Xmas26.', botao: 'Ver!', emoji: '🛒', estilo: ButtonStyle.Danger },
  { id: 'rena', titulo: 'Rena', icone: '🦌', descricao: 'Alimenta a rena da LCN com cenouras. Quem lhe der mais comida ganha recompensas, incluindo o cargo @LCN | Xmas26.', botao: 'Alimentar', emoji: cenoura, estilo: ButtonStyle.Success },
  { id: 'carta', titulo: 'Querido Pai Natal…', icone: '💌', descricao: 'Escreve uma única carta ao Pai Natal e escolhe uma prenda para receber no Natal.', botao: 'Escrever', emoji: '✏️', estilo: ButtonStyle.Danger },
  { id: 'missoes', titulo: 'Missões Diárias', icone: '🎁', descricao: 'Completa a tua missão do dia para ganhar cenouras.', botao: 'Ver!', emoji: '⭐', estilo: ButtonStyle.Danger },
  { id: 'converter', titulo: 'Converter Moedas', icone: '🪙', descricao: 'Troca 100 moedas da carteira do UnbelievaBoat por 1 cenoura. Limite diário de 1.000 cenouras, ou 1.500 com o boost.', botao: 'Converter', emoji: '🔄', estilo: ButtonStyle.Success },
];

export function idBotao(id: string) {
  return `lcnxmas26:${id}`;
}

export async function responderAoBotao(interacao: ButtonInteraction) {
  if (interacao.customId === idBotao('entrar')) {
    await entrar(interacao);
    return;
  }

  if (interacao.customId === idBotao('colecao')) {
    await verColecao(interacao);
    return;
  }

  if (interacao.customId === idBotao('loja')) {
    await verLoja(interacao);
    return;
  }

  if (interacao.customId.startsWith(`${idBotao('loja')}:`)) {
    await comprarNaLoja(interacao);
    return;
  }

  if (interacao.customId === idBotao('converter')) {
    await abrirFormularioConversao(interacao);
    return;
  }

  if (interacao.customId === idBotao('rena') || interacao.customId.startsWith(prefixoAlimentarRena)) {
    await responderARena(interacao);
    return;
  }

  if (interacao.customId === idBotao('missoes')) {
    await verMissaoDiaria(interacao);
    return;
  }

  if (interacao.customId === idBotao('carta')) {
    await verPainelCarta(interacao);
    return;
  }

  if (interacao.customId === botaoEscreverCarta || interacao.customId === botaoRetomarCarta) {
    await escreverCarta(interacao);
    return;
  }

  await interacao.reply({
    content: interacao.customId === idBotao('plantacao')
      ? `Vai à Plantação em <#${canalPlantacao}>.`
      : 'Este botão já não está disponível. Usa o painel de Natal mais recente.',
    flags: MessageFlags.Ephemeral,
  });
}
