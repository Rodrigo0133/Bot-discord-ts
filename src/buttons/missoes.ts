import { MessageFlags, type ButtonInteraction } from 'discord.js';
import { emojiCenoura } from '../cenoura';
import { consultarMissaoDiaria } from '../db/colheitas';
import { diaDoEvento } from '../dia-evento';
import { missaoDoMembro, missoes, premioMissao } from '../missoes-diarias';
import { cargoParticipante } from './entrar';
import { canalPlantacao } from './plantacao';

export async function verMissaoDiaria(interacao: ButtonInteraction) {
  if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(cargoParticipante)) {
    await interacao.reply({ content: 'Entra no evento antes de veres a tua missão diária.', flags: MessageFlags.Ephemeral });
    return;
  }

  await interacao.deferReply({ flags: MessageFlags.Ephemeral });
  const dia = diaDoEvento(new Date());
  const tipo = missaoDoMembro(interacao.user.id, dia);
  const missao = missoes[tipo];
  const estado = await consultarMissaoDiaria(canalPlantacao, interacao.user.id, dia);
  const unidade = tipo === 'call' || tipo === 'partilha' ? 60_000 : 1;
  const progresso = estado.feita ? '✅ Já feita' : `${Math.floor(estado.progresso / unidade)} / ${missao.meta / unidade}${unidade === 1 ? '' : ' min'}`;
  const premio = `${premioMissao.toLocaleString('pt-PT')} ${emojiCenoura}`;
  await interacao.editReply({
    embeds: [{
      title: 'Missões Diárias',
      description: missao.texto,
      color: 0xad6f40,
      fields: [{ name: 'Progresso', value: progresso }, { name: estado.feita ? 'Prémio recebido' : 'Prémio automático', value: premio }],
      footer: { text: 'Renova às 08:00, hora de Lisboa.' },
    }],
  });
}
