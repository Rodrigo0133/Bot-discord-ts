"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prefixoAlimentarRena = void 0;
exports.responderARena = responderARena;
const node_path_1 = require("node:path");
const discord_js_1 = require("discord.js");
const cenoura_1 = require("../cenoura");
const colheitas_1 = require("../db/colheitas");
const entrar_1 = require("./entrar");
const plantacao_1 = require("./plantacao");
exports.prefixoAlimentarRena = 'lcnxmas26:rena:';
const porcoes = [1, 50, 500, 5000];
const imagem = 'Rena_LCN.png';
const numero = new Intl.NumberFormat('pt-PT');
async function responderARena(interacao) {
    if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(entrar_1.cargoParticipante)) {
        await interacao.reply({ content: 'Entra no evento antes de alimentares a rena.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    const membro = interacao.user.id;
    const quantidade = porcoes.find(porcao => `${exports.prefixoAlimentarRena}${porcao}` === interacao.customId);
    const alimentar = interacao.customId.startsWith(exports.prefixoAlimentarRena);
    if (alimentar && quantidade === undefined) {
        await interacao.reply({ content: 'Essa quantidade de cenouras não está disponível.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    if (alimentar)
        await interacao.deferUpdate();
    else
        await interacao.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
    let content = '';
    if (quantidade !== undefined) {
        content = await (0, colheitas_1.alimentarRena)(plantacao_1.canalPlantacao, membro, quantidade)
            ? `Deste **${numero.format(quantidade)} ${cenoura_1.emojiCenoura}** à rena.`
            : 'Não consegui dar essa quantidade à rena. Confirma o teu saldo abaixo.';
    }
    const { saldo, comidas, posicao } = await (0, colheitas_1.consultarRena)(plantacao_1.canalPlantacao, membro);
    const anexo = alimentar ? interacao.message.attachments.find(ficheiro => ficheiro.name === imagem) : undefined;
    const botoes = porcoes.map(porcao => new discord_js_1.ButtonBuilder()
        .setCustomId(`${exports.prefixoAlimentarRena}${porcao}`).setLabel(numero.format(porcao)).setEmoji(cenoura_1.cenoura).setStyle(discord_js_1.ButtonStyle.Success));
    await interacao.editReply({
        content,
        files: anexo ? [] : [new discord_js_1.AttachmentBuilder((0, node_path_1.join)(__dirname, '..', '..', 'assets', imagem), { name: imagem })],
        embeds: [{
                title: 'Rena da LCN',
                image: { url: anexo?.url ?? `attachment://${imagem}` },
                description: 'Alimenta a Rena da LCN com mais cenouras para seres muito bem recompensado.',
                color: 0xad6f40,
                fields: [
                    { name: 'As tuas cenouras', value: `${numero.format(saldo)} ${cenoura_1.emojiCenoura}` },
                    { name: 'Cenouras comidas', value: `${numero.format(comidas)} ${cenoura_1.emojiCenoura}` },
                    { name: 'Classificação da Rena', value: posicao === null ? 'Ainda não deste cenouras à rena.' : `${posicao}.º lugar` },
                ],
            }],
        components: [new discord_js_1.ActionRowBuilder().addComponents(botoes)],
    });
}
