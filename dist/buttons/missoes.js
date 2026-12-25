"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verMissaoDiaria = verMissaoDiaria;
const discord_js_1 = require("discord.js");
const cenoura_1 = require("../cenoura");
const colheitas_1 = require("../db/colheitas");
const dia_evento_1 = require("../dia-evento");
const missoes_diarias_1 = require("../missoes-diarias");
const entrar_1 = require("./entrar");
const plantacao_1 = require("./plantacao");
async function verMissaoDiaria(interacao) {
    if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(entrar_1.cargoParticipante)) {
        await interacao.reply({ content: 'Entra no evento antes de veres a tua missão diária.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    await interacao.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
    const dia = (0, dia_evento_1.diaDoEvento)(new Date());
    const tipo = (0, missoes_diarias_1.missaoDoMembro)(interacao.user.id, dia);
    const missao = missoes_diarias_1.missoes[tipo];
    const estado = await (0, colheitas_1.consultarMissaoDiaria)(plantacao_1.canalPlantacao, interacao.user.id, dia);
    const unidade = tipo === 'call' || tipo === 'partilha' ? 60_000 : 1;
    const progresso = estado.feita ? '✅ Já feita' : `${Math.floor(estado.progresso / unidade)} / ${missao.meta / unidade}${unidade === 1 ? '' : ' min'}`;
    const premio = `${missoes_diarias_1.premioMissao.toLocaleString('pt-PT')} ${cenoura_1.emojiCenoura}`;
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
