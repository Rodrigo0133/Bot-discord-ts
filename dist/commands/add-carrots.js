"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.comandoAdicionarCenouras = void 0;
exports.executarAdicionarCenouras = executarAdicionarCenouras;
const discord_js_1 = require("discord.js");
const cenoura_1 = require("../cenoura");
const plantacao_1 = require("../buttons/plantacao");
const colheitas_1 = require("../db/colheitas");
const regras_1 = require("../regras");
exports.comandoAdicionarCenouras = new discord_js_1.SlashCommandBuilder()
    .setName('add-carrots')
    .setDescription('Adiciona cenouras ao saldo de um membro.')
    .addUserOption(opcao => opcao.setName('pessoa').setDescription('Membro que recebe as cenouras.').setRequired(true))
    .addIntegerOption(opcao => opcao.setName('quantidade').setDescription('Número de cenouras a adicionar.')
    .setMinValue(1).setMaxValue(Number.MAX_SAFE_INTEGER).setRequired(true));
async function executarAdicionarCenouras(interacao) {
    if (!interacao.inCachedGuild() || !(0, regras_1.temCargoAutorizado)(interacao.member.roles.cache.keys())) {
        await interacao.reply({ content: 'Só podes usar este comando se tiveres um dos cargos autorizados.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    const pessoa = interacao.options.getMember('pessoa');
    if (!pessoa) {
        await interacao.reply({ content: 'Escolhe um membro deste servidor.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    const quantidade = interacao.options.getInteger('quantidade', true);
    if (!(0, regras_1.quantidadeCenourasValida)(quantidade)) {
        await interacao.reply({ content: 'A quantidade tem de ser um número inteiro positivo.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    await interacao.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
    let creditada;
    try {
        creditada = await (0, colheitas_1.adicionarCenouras)(plantacao_1.canalPlantacao, pessoa.id, quantidade);
    }
    catch (erro) {
        console.error('Falha ao adicionar cenouras.', erro);
        await interacao.editReply('Não consegui adicionar as cenouras.');
        return;
    }
    await interacao.editReply({
        content: creditada
            ? `Adicionaste **${quantidade} cenouras** a <@${pessoa.id}>. ${cenoura_1.emojiCenoura}`
            : 'Esta quantidade ultrapassa o limite de cenouras do membro.',
        allowedMentions: { parse: [] },
    });
}
