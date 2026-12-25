"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cargoParticipante = void 0;
exports.entrar = entrar;
const discord_js_1 = require("discord.js");
exports.cargoParticipante = '1564057294696616117';
async function entrar(interacao) {
    await interacao.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
    let resposta;
    try {
        if (!interacao.inCachedGuild())
            throw new Error('Servidor do painel indisponível.');
        const membro = interacao.member;
        if (membro.roles.cache.has(exports.cargoParticipante)) {
            resposta = 'Já estás a participar no evento LCNXMAS.';
        }
        else {
            await membro.roles.add(exports.cargoParticipante);
            resposta = 'Estás oficialmente a participar do evento LCNXMAS.';
        }
    }
    catch (erro) {
        console.error('Falha ao atribuir o cargo de participante.', erro instanceof Error ? erro.message : erro);
        resposta = 'Não consegui atribuir-te o cargo de participante. Avisa a equipa do servidor.';
    }
    await interacao.editReply(resposta);
}
