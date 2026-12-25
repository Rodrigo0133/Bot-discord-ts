import { join } from 'node:path';
import { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, MessageFlags, type ButtonInteraction } from 'discord.js';
import { cenoura, emojiCenoura } from '../cenoura';
import { alimentarRena, consultarRena } from '../db/colheitas';
import { cargoParticipante } from './entrar';
import { canalPlantacao } from './plantacao';

export const prefixoAlimentarRena = 'lcnxmas26:rena:';
const porcoes = [1, 50, 500, 5000];
const imagem = 'Rena_LCN.png';
const numero = new Intl.NumberFormat('pt-PT');

export async function responderARena(interacao: ButtonInteraction) {
  if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(cargoParticipante)) {
    await interacao.reply({ content: 'Entra no evento antes de alimentares a rena.', flags: MessageFlags.Ephemeral });
    return;
  }

  const membro = interacao.user.id;
  const quantidade = porcoes.find(porcao => `${prefixoAlimentarRena}${porcao}` === interacao.customId);
  const alimentar = interacao.customId.startsWith(prefixoAlimentarRena);
  if (alimentar && quantidade === undefined) {
    await interacao.reply({ content: 'Essa quantidade de cenouras não está disponível.', flags: MessageFlags.Ephemeral });
    return;
  }

  if (alimentar) await interacao.deferUpdate();
  else await interacao.deferReply({ flags: MessageFlags.Ephemeral });

  let content = '';
  if (quantidade !== undefined) {
    content = await alimentarRena(canalPlantacao, membro, quantidade)
      ? `Deste **${numero.format(quantidade)} ${emojiCenoura}** à rena.`
      : 'Não consegui dar essa quantidade à rena. Confirma o teu saldo abaixo.';
  }

  const { saldo, comidas, posicao } = await consultarRena(canalPlantacao, membro);
  const anexo = alimentar ? interacao.message.attachments.find(ficheiro => ficheiro.name === imagem) : undefined;
  const botoes = porcoes.map(porcao => new ButtonBuilder()
    .setCustomId(`${prefixoAlimentarRena}${porcao}`).setLabel(numero.format(porcao)).setEmoji(cenoura).setStyle(ButtonStyle.Success));
  await interacao.editReply({
    content,
    files: anexo ? [] : [new AttachmentBuilder(join(__dirname, '..', '..', 'assets', imagem), { name: imagem })],
    embeds: [{
      title: 'Rena da LCN',
      image: { url: anexo?.url ?? `attachment://${imagem}` },
      description: 'Alimenta a Rena da LCN com mais cenouras para seres muito bem recompensado.',
      color: 0xad6f40,
      fields: [
        { name: 'As tuas cenouras', value: `${numero.format(saldo)} ${emojiCenoura}` },
        { name: 'Cenouras comidas', value: `${numero.format(comidas)} ${emojiCenoura}` },
        { name: 'Classificação da Rena', value: posicao === null ? 'Ainda não deste cenouras à rena.' : `${posicao}.º lugar` },
      ],
    }],
    components: [new ActionRowBuilder<ButtonBuilder>().addComponents(botoes)],
  });
}
