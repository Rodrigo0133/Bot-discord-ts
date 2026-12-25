"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verColecao = verColecao;
const discord_js_1 = require("discord.js");
const cenoura_1 = require("../cenoura");
const colheitas_1 = require("../db/colheitas");
const entrar_1 = require("./entrar");
const plantacao_1 = require("./plantacao");
async function consultarColecao(membro) {
    const { saldos, totais, boosts } = await (0, colheitas_1.consultarSaldos)(plantacao_1.canalPlantacao, membro.id);
    const saldo = saldos.get(membro.id) ?? 0;
    if (saldo === 0)
        return { saldo, posicao: null, boosts };
    const ganho = totais.get(membro.id) ?? saldo;
    let posicao = 1;
    for (const [id, outroSaldo] of saldos) {
        const outroGanho = totais.get(id) ?? outroSaldo;
        if (id === membro.id || outroSaldo < saldo || (outroSaldo === saldo && outroGanho < ganho))
            continue;
        try {
            const candidato = await membro.guild.members.fetch({ user: id, force: true, cache: false });
            if (!candidato.roles.cache.has(entrar_1.cargoParticipante))
                continue;
            const empate = outroSaldo === saldo && outroGanho === ganho;
            if (!empate || (candidato.joinedTimestamp !== null && membro.joinedTimestamp !== null &&
                candidato.joinedTimestamp < membro.joinedTimestamp))
                posicao++;
        }
        catch (erro) {
            if (!(erro instanceof discord_js_1.DiscordAPIError && erro.code === discord_js_1.RESTJSONErrorCodes.UnknownMember))
                throw erro;
        }
    }
    return { saldo, posicao, boosts };
}
async function verColecao(interacao) {
    await interacao.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
    if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(entrar_1.cargoParticipante)) {
        await interacao.editReply('Entra no evento para veres a tua coleção.');
        return;
    }
    let colecao;
    try {
        colecao = await consultarColecao(interacao.member);
    }
    catch (erro) {
        console.error('Falha ao consultar a coleção.', erro instanceof Error ? erro.message : erro);
        await interacao.editReply('Não consegui consultar a tua coleção. Tenta novamente.');
        return;
    }
    const boosts = [];
    if (colecao.boosts.cenouras)
        boosts.push('Boost de cenouras (+20% nas colheitas)');
    if (colecao.boosts.conversao)
        boosts.push('Boost de conversão (+500 no limite diário)');
    await interacao.editReply({
        embeds: [{
                title: '🧰 Coleção',
                color: 0xad6f40,
                fields: [
                    { name: `${cenoura_1.emojiCenoura} Saldo atual`, value: String(colecao.saldo) },
                    { name: '✨ Boosts', value: boosts.join('\n') || 'Nenhum' },
                    { name: '🏆 Ranking', value: colecao.posicao === null ? 'Sem classificação' : `${colecao.posicao}.º lugar` },
                ],
            }],
    });
}
