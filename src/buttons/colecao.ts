import { DiscordAPIError, RESTJSONErrorCodes, MessageFlags, type GuildMember, type ButtonInteraction } from 'discord.js';
import { emojiCenoura } from '../cenoura';
import { consultarSaldos } from '../db/colheitas';
import { cargoParticipante } from './entrar';
import { canalPlantacao } from './plantacao';

async function consultarColecao(membro: GuildMember) {
  const { saldos, totais, boosts } = await consultarSaldos(canalPlantacao, membro.id);
  const saldo = saldos.get(membro.id) ?? 0;
  if (saldo === 0) return { saldo, posicao: null, boosts };

  const ganho = totais.get(membro.id) ?? saldo;
  let posicao = 1;
  for (const [id, outroSaldo] of saldos) {
    const outroGanho = totais.get(id) ?? outroSaldo;
    if (id === membro.id || outroSaldo < saldo || (outroSaldo === saldo && outroGanho < ganho)) continue;
    try {
      const candidato = await membro.guild.members.fetch({ user: id, force: true, cache: false });
      if (!candidato.roles.cache.has(cargoParticipante)) continue;
      const empate = outroSaldo === saldo && outroGanho === ganho;
      if (!empate || (candidato.joinedTimestamp !== null && membro.joinedTimestamp !== null &&
          candidato.joinedTimestamp < membro.joinedTimestamp)) posicao++;
    } catch (erro) {
      if (!(erro instanceof DiscordAPIError && erro.code === RESTJSONErrorCodes.UnknownMember)) throw erro;
    }
  }
  return { saldo, posicao, boosts };
}

export async function verColecao(interacao: ButtonInteraction) {
  await interacao.deferReply({ flags: MessageFlags.Ephemeral });
  if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(cargoParticipante)) {
    await interacao.editReply('Entra no evento para veres a tua coleção.');
    return;
  }

  let colecao;
  try {
    colecao = await consultarColecao(interacao.member);
  } catch (erro) {
    console.error('Falha ao consultar a coleção.', erro instanceof Error ? erro.message : erro);
    await interacao.editReply('Não consegui consultar a tua coleção. Tenta novamente.');
    return;
  }

  const boosts = [];
  if (colecao.boosts.cenouras) boosts.push('Boost de cenouras (+20% nas colheitas)');
  if (colecao.boosts.conversao) boosts.push('Boost de conversão (+500 no limite diário)');

  await interacao.editReply({
    embeds: [{
      title: '🧰 Coleção',
      color: 0xad6f40,
      fields: [
        { name: `${emojiCenoura} Saldo atual`, value: String(colecao.saldo) },
        { name: '✨ Boosts', value: boosts.join('\n') || 'Nenhum' },
        { name: '🏆 Ranking', value: colecao.posicao === null ? 'Sem classificação' : `${colecao.posicao}.º lugar` },
      ],
    }],
  });
}
