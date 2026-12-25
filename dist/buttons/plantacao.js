"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.botaoColher = exports.canalPlantacao = void 0;
exports.criarPlantacao = criarPlantacao;
const node_crypto_1 = require("node:crypto");
const discord_js_1 = require("discord.js");
const colheitas_1 = require("../db/colheitas");
const cenoura_1 = require("../cenoura");
const entrar_1 = require("./entrar");
exports.canalPlantacao = '1569124521917685781';
exports.botaoColher = 'lcnxmas26:colher';
function mensagemEncerrada(vencedor) {
    return {
        content: vencedor
            ? `Esta colheita terminou. <@${vencedor}> colheu as cenouras.`
            : 'Esta colheita terminou.',
        components: [], embeds: [], allowedMentions: { parse: [] },
    };
}
async function anunciarColheita({ message, user }) {
    const fim = Date.now() + 10_000;
    try {
        // Desconta o tempo de cada edição para não prolongar a contagem com a latência do Discord.
        for (let segundos = 10; segundos > 0; segundos--) {
            const proximo = fim - (segundos - 1) * 1000;
            if (Date.now() >= proximo)
                continue;
            await message.edit({
                content: `${cenoura_1.emojiCenoura} A colher cenouras… **${segundos} s**`,
                components: [], embeds: [], allowedMentions: { parse: [] },
            });
            const espera = proximo - Date.now();
            if (espera > 0)
                await new Promise(resolve => setTimeout(resolve, espera));
        }
    }
    catch (erro) {
        console.error('Contagem da colheita interrompida.', message.id, erro instanceof Error ? erro.name : 'Erro');
        // Uma falha visual não pode antecipar a revelação do prémio.
        const restante = fim - Date.now();
        if (restante > 0)
            await new Promise(resolve => setTimeout(resolve, restante));
    }
    void message.edit(mensagemEncerrada(user.id)).catch(erro => {
        console.error('Não foi possível anunciar o vencedor da colheita.', message.id, erro.message);
    });
}
function criarPlantacao() {
    const colheitas = (0, colheitas_1.abrirColheitas)(exports.canalPlantacao);
    async function publicar(canal) {
        const cargos = canal.guild.roles.cache.filter(cargo => cargo.name.toLowerCase() === 'natal_26');
        const cargo = cargos.size === 1 ? cargos.first() : undefined;
        if (!cargo)
            console.warn('Não encontrei um único cargo natal_26. Colheita publicada sem menção.');
        const botao = new discord_js_1.ButtonBuilder().setCustomId(exports.botaoColher).setLabel('Colher')
            .setEmoji(cenoura_1.cenoura).setStyle(discord_js_1.ButtonStyle.Success);
        const mensagem = await canal.send({
            content: cargo ? `<@&${cargo.id}>` : undefined,
            allowedMentions: { parse: [], roles: cargo ? [cargo.id] : [] },
            embeds: [{ title: 'Hora da Colheita!', description: 'O primeiro participante a clicar em **Colher** ganha as cenouras!', color: 0xf28c28 }],
            components: [new discord_js_1.ActionRowBuilder().addComponents(botao)],
        });
        const anterior = await colheitas.abrir(mensagem.id);
        if (anterior) {
            await canal.messages.edit(anterior.mensagem, mensagemEncerrada(anterior.vencedor))
                .catch(erro => console.error('Não foi possível atualizar a colheita anterior.', erro.message));
        }
    }
    function agendar(canal) {
        const intervalo = (0, node_crypto_1.randomInt)(30 * 60_000, 180 * 60_000 + 1);
        setTimeout(async () => {
            try {
                await publicar(canal);
            }
            catch (erro) {
                console.error('Falha ao publicar a colheita.', erro);
            }
            finally {
                agendar(canal);
            }
        }, intervalo);
    }
    async function iniciar(cliente) {
        const canal = await cliente.channels.fetch(exports.canalPlantacao);
        if (canal?.type !== discord_js_1.ChannelType.GuildText)
            throw new Error('Canal da plantação indisponível.');
        await publicar(canal);
        agendar(canal);
    }
    async function registarColheita(interacao) {
        try {
            const cenouras = (0, node_crypto_1.randomInt)(100, 1001);
            const resultado = await colheitas.colher(interacao.message.id, interacao.user.id, cenouras);
            if (typeof resultado === 'number') {
                await anunciarColheita(interacao);
                return `Colheste **${resultado} cenouras**! ${cenoura_1.emojiCenoura}`;
            }
            const respostas = {
                repetida: 'Já colheste nesta colheita.',
                encerrada: 'Esta colheita já terminou.',
                limite: 'Esta colheita ultrapassaria o teu limite de cenouras.',
            };
            return respostas[resultado];
        }
        catch (erro) {
            console.error('Erro ao registar a colheita na base de dados.', {
                interactionId: interacao.id,
                messageId: interacao.message.id,
            }, erro);
            return 'Não foi possível confirmar a colheita. Consulta a tua Coleção antes de tentares novamente.';
        }
    }
    async function colher(interacao) {
        if (!interacao.inCachedGuild() || interacao.channel?.type !== discord_js_1.ChannelType.GuildText ||
            !interacao.member.roles.cache.has(entrar_1.cargoParticipante)) {
            await interacao.reply({ content: 'Entra no evento antes de colher.', flags: discord_js_1.MessageFlags.Ephemeral });
            return;
        }
        // Reserva tempo para enviar a primeira resposta dentro dos 3 segundos do Discord.
        const resultado = registarColheita(interacao);
        let temporizador;
        const prazo = new Promise(resolve => {
            temporizador = setTimeout(() => resolve(null), 1000);
        });
        const resposta = await Promise.race([resultado, prazo]).finally(() => clearTimeout(temporizador));
        if (resposta !== null) {
            await interacao.reply({ content: resposta, flags: discord_js_1.MessageFlags.Ephemeral });
            return;
        }
        // O aviso continua útil se o Discord recusar a edição. Aguarda a mesma escrita.
        await interacao.reply({
            content: `${cenoura_1.emojiCenoura} A colher cenouras… Se o resultado não aparecer, consulta a tua Coleção.`,
            flags: discord_js_1.MessageFlags.Ephemeral,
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
