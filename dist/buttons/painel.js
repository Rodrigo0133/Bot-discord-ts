"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.opcoes = void 0;
exports.idBotao = idBotao;
exports.responderAoBotao = responderAoBotao;
const carta_1 = require("./carta");
const cenoura_1 = require("../cenoura");
const plantacao_1 = require("./plantacao");
const colecao_1 = require("./colecao");
const converter_1 = require("./converter");
const entrar_1 = require("./entrar");
const loja_1 = require("./loja");
const missoes_1 = require("./missoes");
const rena_1 = require("./rena");
const discord_js_1 = require("discord.js");
exports.opcoes = [
    { id: 'entrar', titulo: 'Participar', icone: '🗓️', descricao: 'Participa oficialmente no evento de Natal.', botao: 'Entrar', emoji: '🎄', estilo: discord_js_1.ButtonStyle.Success },
    { id: 'plantacao', titulo: 'Plantação', icone: cenoura_1.emojiCenoura, descricao: 'Visita a plantação e faz colheitas para conseguir cenouras.', botao: 'Ir!', emoji: cenoura_1.cenoura, estilo: discord_js_1.ButtonStyle.Danger },
    { id: 'colecao', titulo: 'Coleção', icone: '🧰', descricao: 'Vê quantas cenouras tens guardadas, os teus boosts e a tua posição no ranking.', botao: 'Ver!', emoji: '🔎', estilo: discord_js_1.ButtonStyle.Danger },
    { id: 'loja', titulo: 'Loja', icone: '🏪', descricao: 'Troca cenouras por recursos, incluindo o cargo @LCN | Xmas26.', botao: 'Ver!', emoji: '🛒', estilo: discord_js_1.ButtonStyle.Danger },
    { id: 'rena', titulo: 'Rena', icone: '🦌', descricao: 'Alimenta a rena da LCN com cenouras. Quem lhe der mais comida ganha recompensas, incluindo o cargo @LCN | Xmas26.', botao: 'Alimentar', emoji: cenoura_1.cenoura, estilo: discord_js_1.ButtonStyle.Success },
    { id: 'carta', titulo: 'Querido Pai Natal…', icone: '💌', descricao: 'Escreve uma única carta ao Pai Natal e escolhe uma prenda para receber no Natal.', botao: 'Escrever', emoji: '✏️', estilo: discord_js_1.ButtonStyle.Danger },
    { id: 'missoes', titulo: 'Missões Diárias', icone: '🎁', descricao: 'Completa a tua missão do dia para ganhar cenouras.', botao: 'Ver!', emoji: '⭐', estilo: discord_js_1.ButtonStyle.Danger },
    { id: 'converter', titulo: 'Converter Moedas', icone: '🪙', descricao: 'Troca 100 moedas da carteira do UnbelievaBoat por 1 cenoura. Limite diário de 1.000 cenouras, ou 1.500 com o boost.', botao: 'Converter', emoji: '🔄', estilo: discord_js_1.ButtonStyle.Success },
];
function idBotao(id) {
    return `lcnxmas26:${id}`;
}
async function responderAoBotao(interacao) {
    if (interacao.customId === idBotao('entrar')) {
        await (0, entrar_1.entrar)(interacao);
        return;
    }
    if (interacao.customId === idBotao('colecao')) {
        await (0, colecao_1.verColecao)(interacao);
        return;
    }
    if (interacao.customId === idBotao('loja')) {
        await (0, loja_1.verLoja)(interacao);
        return;
    }
    if (interacao.customId.startsWith(`${idBotao('loja')}:`)) {
        await (0, loja_1.comprarNaLoja)(interacao);
        return;
    }
    if (interacao.customId === idBotao('converter')) {
        await (0, converter_1.abrirFormularioConversao)(interacao);
        return;
    }
    if (interacao.customId === idBotao('rena') || interacao.customId.startsWith(rena_1.prefixoAlimentarRena)) {
        await (0, rena_1.responderARena)(interacao);
        return;
    }
    if (interacao.customId === idBotao('missoes')) {
        await (0, missoes_1.verMissaoDiaria)(interacao);
        return;
    }
    if (interacao.customId === idBotao('carta')) {
        await (0, carta_1.verPainelCarta)(interacao);
        return;
    }
    if (interacao.customId === carta_1.botaoEscreverCarta || interacao.customId === carta_1.botaoRetomarCarta) {
        await (0, carta_1.escreverCarta)(interacao);
        return;
    }
    await interacao.reply({
        content: interacao.customId === idBotao('plantacao')
            ? `Vai à Plantação em <#${plantacao_1.canalPlantacao}>.`
            : 'Este botão já não está disponível. Usa o painel de Natal mais recente.',
        flags: discord_js_1.MessageFlags.Ephemeral,
    });
}
