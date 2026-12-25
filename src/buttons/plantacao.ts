import { randomInt } from 'node:crypto';
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, MessageFlags,
  type ButtonInteraction, type Client, type TextChannel,
} from 'discord.js';
import { abrirColheitas } from '../db/colheitas';
import { calcularCenourasComBoost } from '../regras';
import { cargoParticipante } from './entrar';

export const canalPlantacao = '1569124521917685781';
export const botaoColher = 'lcnxmas26:colher';

export function criarPlantacao() {
  const colheitas = abrirColheitas(canalPlantacao);

  async function publicar(canal: TextChannel) {
    const botao = new ButtonBuilder().setCustomId(botaoColher).setLabel('Colher')
      .setEmoji({ name: '🥕' }).setStyle(ButtonStyle.Success);
    const mensagem = await canal.send({
      embeds: [{ title: 'Hora da Colheita!', description: 'Cada participante pode colher uma vez nesta mensagem.', color: 0xf28c28 }],
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(botao)],
    });
    const anterior = await colheitas.abrir(mensagem.id);
    if (anterior) {
      await canal.messages.edit(anterior, { content: 'Esta colheita terminou.', embeds: [], components: [] })
        .catch(erro => console.error('Não foi possível atualizar a colheita anterior.', erro.message));
    }
  }

  function agendar(canal: TextChannel) {
    const intervalo = randomInt(30 * 60_000, 180 * 60_000 + 1);
    setTimeout(async () => {
      try {
        await publicar(canal);
      } catch (erro) {
        console.error('Falha ao publicar a colheita.', erro);
      } finally {
        agendar(canal);
      }
    }, intervalo);
  }

  async function iniciar(cliente: Client<true>) {
    const canal = await cliente.channels.fetch(canalPlantacao);
    if (canal?.type !== ChannelType.GuildText) throw new Error('Canal da plantação indisponível.');
    await publicar(canal);
    agendar(canal);
  }

  async function colher(interacao: ButtonInteraction) {
    if (!interacao.inCachedGuild() || interacao.channel?.type !== ChannelType.GuildText ||
        !interacao.member.roles.cache.has(cargoParticipante)) {
      await interacao.reply({ content: 'Entra no evento antes de colher.', flags: MessageFlags.Ephemeral });
      return;
    }

    // Reconhece imediatamente o clique; a operação na base de dados pode demorar.
    await interacao.deferReply({ flags: MessageFlags.Ephemeral });

    let resposta: string;
    try {
      const cenouras = randomInt(100, 1001);
      const resultado = await colheitas.colher(interacao.message.id, interacao.user.id, cenouras);
      const respostas = {
        repetida: 'Já colheste nesta colheita.',
        encerrada: 'Esta colheita já terminou.',
        limite: 'Esta colheita ultrapassaria o teu limite de cenouras.',
      };
      resposta = typeof resultado === 'number'
        ? `Colheste **${resultado} cenouras**! 🥕`
        : respostas[resultado];
    } catch (erro) {
      console.error('Erro ao registar a colheita na base de dados.', {
        interactionId: interacao.id,
        messageId: interacao.message.id,
      }, erro);
      resposta = 'Não foi possível confirmar a colheita. Consulta a tua Coleção antes de tentares novamente.';
    }

    // Nunca repetir a operação de colheita se apenas a resposta do Discord falhar.
    await interacao.editReply(resposta).catch(erro => {
      console.error('A colheita foi processada, mas não foi possível atualizar a resposta do Discord.', {
        interactionId: interacao.id,
        messageId: interacao.message.id,
      }, erro);
    });
  }

  return { iniciar, colher };
}
