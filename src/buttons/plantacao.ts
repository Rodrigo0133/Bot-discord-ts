import { randomInt } from 'node:crypto';
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, MessageFlags,
  type ButtonInteraction, type Client, type TextChannel,
} from 'discord.js';
import { abrirColheitas } from '../db/colheitas';
import { cenoura, emojiCenoura } from '../cenoura';
import { cargoParticipante } from './entrar';

export const canalPlantacao = '1569124521917685781';
export const botaoColher = 'lcnxmas26:colher';

function mensagemEncerrada(vencedor?: string) {
  return {
    content: vencedor
      ? `Esta colheita terminou. <@${vencedor}> colheu as cenouras.`
      : 'Esta colheita terminou.',
    components: [], embeds: [], allowedMentions: { parse: [] },
  };
}

async function anunciarColheita({ message, user }: ButtonInteraction) {
  const fim = Date.now() + 10_000;
  try {
    // Desconta o tempo de cada edição para não prolongar a contagem com a latência do Discord.
    for (let segundos = 10; segundos > 0; segundos--) {
      const proximo = fim - (segundos - 1) * 1000;
      if (Date.now() >= proximo) continue;
      await message.edit({
        content: `${emojiCenoura} A colher cenouras… **${segundos} s**`,
        components: [], embeds: [], allowedMentions: { parse: [] },
      });
      const espera = proximo - Date.now();
      if (espera > 0) await new Promise(resolve => setTimeout(resolve, espera));
    }
  } catch (erro) {
    console.error('Contagem da colheita interrompida.', message.id, erro instanceof Error ? erro.name : 'Erro');
    // Uma falha visual não pode antecipar a revelação do prémio.
    const restante = fim - Date.now();
    if (restante > 0) await new Promise(resolve => setTimeout(resolve, restante));
  }
  void message.edit(mensagemEncerrada(user.id)).catch(erro => {
    console.error('Não foi possível anunciar o vencedor da colheita.', message.id, erro.message);
  });
}

export function criarPlantacao() {
  const colheitas = abrirColheitas(canalPlantacao);

  async function publicar(canal: TextChannel) {
    const cargos = canal.guild.roles.cache.filter(cargo => cargo.name.toLowerCase() === 'natal_26');
    const cargo = cargos.size === 1 ? cargos.first() : undefined;
    if (!cargo) console.warn('Não encontrei um único cargo natal_26. Colheita publicada sem menção.');
    const botao = new ButtonBuilder().setCustomId(botaoColher).setLabel('Colher')
      .setEmoji(cenoura).setStyle(ButtonStyle.Success);
    const mensagem = await canal.send({
      content: cargo ? `<@&${cargo.id}>` : undefined,
      allowedMentions: { parse: [], roles: cargo ? [cargo.id] : [] },
      embeds: [{ title: 'Hora da Colheita!', description: 'O primeiro participante a clicar em **Colher** ganha as cenouras!', color: 0xf28c28 }],
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(botao)],
    });
    const anterior = await colheitas.abrir(mensagem.id);
    if (anterior) {
      await canal.messages.edit(anterior.mensagem, mensagemEncerrada(anterior.vencedor))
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

  async function registarColheita(interacao: ButtonInteraction) {
    try {
      const cenouras = randomInt(100, 1001);
      const resultado = await colheitas.colher(interacao.message.id, interacao.user.id, cenouras);
      if (typeof resultado === 'number') {
        await anunciarColheita(interacao);
        return `Colheste **${resultado} cenouras**! ${emojiCenoura}`;
      }
      const respostas = {
        repetida: 'Já colheste nesta colheita.',
        encerrada: 'Esta colheita já terminou.',
        limite: 'Esta colheita ultrapassaria o teu limite de cenouras.',
      };
      return respostas[resultado];
    } catch (erro) {
      console.error('Erro ao registar a colheita na base de dados.', {
        interactionId: interacao.id,
        messageId: interacao.message.id,
      }, erro);
      return 'Não foi possível confirmar a colheita. Consulta a tua Coleção antes de tentares novamente.';
    }
  }

  async function colher(interacao: ButtonInteraction) {
    if (!interacao.inCachedGuild() || interacao.channel?.type !== ChannelType.GuildText ||
        !interacao.member.roles.cache.has(cargoParticipante)) {
      await interacao.reply({ content: 'Entra no evento antes de colher.', flags: MessageFlags.Ephemeral });
      return;
    }

    // Reserva tempo para enviar a primeira resposta dentro dos 3 segundos do Discord.
    const resultado = registarColheita(interacao);
    let temporizador: NodeJS.Timeout;
    const prazo = new Promise<null>(resolve => {
      temporizador = setTimeout(() => resolve(null), 1000);
    });
    const resposta = await Promise.race([resultado, prazo]).finally(() => clearTimeout(temporizador));
    if (resposta !== null) {
      await interacao.reply({ content: resposta, flags: MessageFlags.Ephemeral });
      return;
    }

    // O aviso continua útil se o Discord recusar a edição. Aguarda a mesma escrita.
    await interacao.reply({
      content: `${emojiCenoura} A colher cenouras… Se o resultado não aparecer, consulta a tua Coleção.`,
      flags: MessageFlags.Ephemeral,
    });
    await interacao.editReply(await resultado).catch(erro => {
      console.error('A colheita foi processada, mas não foi possível atualizar a resposta do Discord.', {
        interactionId: interacao.id,
        messageId: interacao.message.id,
      }, erro);
    });
  }

  return { iniciar, colher };
}
