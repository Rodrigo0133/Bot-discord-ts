"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formularioCarta = exports.botaoRetomarCarta = exports.botaoEscreverCarta = void 0;
exports.verPainelCarta = verPainelCarta;
exports.escreverCarta = escreverCarta;
exports.submeterCarta = submeterCarta;
const node_path_1 = require("node:path");
const discord_js_1 = require("discord.js");
const cartas_1 = require("../db/cartas");
const entrar_1 = require("./entrar");
exports.botaoEscreverCarta = 'lcnxmas26:carta:escrever';
exports.botaoRetomarCarta = 'lcnxmas26:carta:retomar';
exports.formularioCarta = 'lcnxmas26:carta:formulario';
const canalCartas = '1576988028855910542';
const cargoXmas26 = '1574534655322095616';
const cargoLevel600 = '1542896491457417367';
const banner = 'Querido_Pai_Natal.png';
const moeda = '<:coins:1185767487925661716>';
const maximoMoedas = 500_000;
const numero = new Intl.NumberFormat('pt-PT');
const prendas = {
    cargo: 'Cargo exclusivo',
    pet: 'Qualquer pet',
    petMaximo: 'Nível máximo no teu pet',
    moedas: 'Até 500.000 moedas',
    niveis: 'Todos os cargos de Level, exceto o Level 600',
    chicken: '1 Chicken',
};
async function verPainelCarta(interacao) {
    if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(entrar_1.cargoParticipante)) {
        await interacao.reply({ content: 'Entra no evento antes de escreveres ao Pai Natal.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    // Confirma o clique antes de consultar o MongoDB e carregar o anexo.
    await interacao.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
    const existente = await (0, cartas_1.abrirCarta)(interacao.guildId, interacao.user.id).consultar();
    const painel = new discord_js_1.EmbedBuilder().setTitle('Querido Pai Natal…').setColor(0xad6f40).setDescription([
        'Escreve uma carta para o Pai Natal a pedir um único presente para receber no dia 25 de dezembro. Podes escolher entre as seguintes opções:',
        '',
        `- Qualquer cargo exclusivo, exceto o novo cargo <@&${cargoXmas26}>`,
        '- Qualquer pet',
        '- Nível máximo no teu pet',
        `- Até 500.000 ${moeda}`,
        `- Todos os cargos de Level, exceto <@&${cargoLevel600}>`,
        '- 1 Chicken',
        '',
        'Não peças nada que prejudique o servidor, como cargos da Equipa de Suporte, criar ou apagar canais ou castigar alguém.',
        '',
        'Cada participante pode enviar uma única carta.',
    ].join('\n')).setImage(`attachment://${banner}`);
    const botao = new discord_js_1.ButtonBuilder().setCustomId(existente ? exports.botaoRetomarCarta : exports.botaoEscreverCarta)
        .setLabel(existente ? 'Verificar entrega' : 'Escrever Carta').setEmoji('📩').setStyle(discord_js_1.ButtonStyle.Secondary);
    await interacao.editReply({
        embeds: [painel],
        files: [new discord_js_1.AttachmentBuilder((0, node_path_1.join)(__dirname, '..', '..', 'assets', banner), { name: banner })],
        components: [new discord_js_1.ActionRowBuilder().addComponents(botao)],
        allowedMentions: { parse: [] },
    });
}
async function escreverCarta(interacao) {
    if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(entrar_1.cargoParticipante)) {
        await interacao.reply({ content: 'Entra no evento antes de escreveres ao Pai Natal.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    if (interacao.customId === exports.botaoRetomarCarta) {
        await interacao.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
        await interacao.editReply(await entregarCarta(interacao.guild, (0, cartas_1.abrirCarta)(interacao.guildId, interacao.user.id)));
        return;
    }
    const presente = new discord_js_1.StringSelectMenuBuilder().setCustomId('presente').setPlaceholder('Escolhe um único presente')
        .setRequired(true).setMinValues(1).setMaxValues(1)
        .addOptions(Object.entries(prendas).map(([value, label]) => ({ value, label })));
    const detalhe = new discord_js_1.TextInputBuilder().setCustomId('detalhes').setStyle(discord_js_1.TextInputStyle.Short)
        .setMaxLength(100).setRequired(false).setPlaceholder('Ex.: nome do pet, nome do cargo ou 500000');
    const texto = new discord_js_1.TextInputBuilder().setCustomId('texto').setStyle(discord_js_1.TextInputStyle.Paragraph)
        .setMaxLength(2000).setRequired(true).setPlaceholder('Querido Pai Natal…');
    const formulario = new discord_js_1.ModalBuilder().setCustomId(exports.formularioCarta).setTitle('Querido Pai Natal…').addLabelComponents(new discord_js_1.LabelBuilder().setLabel('Presente').setStringSelectMenuComponent(presente), new discord_js_1.LabelBuilder().setLabel('Detalhes do presente').setDescription('Indica o cargo, o pet ou a quantidade de moedas, se aplicável.')
        .setTextInputComponent(detalhe), new discord_js_1.LabelBuilder().setLabel('A tua carta').setTextInputComponent(texto));
    await interacao.showModal(formulario);
}
async function interpretarPresente(guild, escolha, detalhe) {
    switch (escolha) {
        case 'cargo': {
            if (!detalhe)
                return { erro: 'Indica o nome ou o ID do cargo exclusivo.' };
            const id = /^(?:<@&)?(\d{17,20})>?$/.exec(detalhe)?.[1];
            const nome = detalhe.replace(/^@/, '').normalize('NFKC').toLowerCase();
            const cargos = (await guild.roles.fetch()).filter(cargo => id ? cargo.id === id : cargo.name.normalize('NFKC').toLowerCase() === nome);
            if (cargos.size > 1)
                return { erro: 'Há mais de um cargo com esse nome. Indica o ID do cargo.' };
            const cargo = cargos.first();
            if (!cargo || cargo.id === guild.id || cargo.id === cargoXmas26 || cargo.id === cargoLevel600 || cargo.managed ||
                /\b(suporte|support|staff|admin|administração|moderador(?:a)?|moderação|equipa)\b/i.test(cargo.name.normalize('NFKC')) ||
                cargo.permissions.any([discord_js_1.PermissionFlagsBits.Administrator, discord_js_1.PermissionFlagsBits.ManageGuild, discord_js_1.PermissionFlagsBits.ManageChannels,
                    discord_js_1.PermissionFlagsBits.ManageRoles, discord_js_1.PermissionFlagsBits.KickMembers, discord_js_1.PermissionFlagsBits.BanMembers, discord_js_1.PermissionFlagsBits.ModerateMembers,
                    discord_js_1.PermissionFlagsBits.ManageMessages, discord_js_1.PermissionFlagsBits.ManageWebhooks])) {
                return { erro: 'Escolhe um cargo exclusivo permitido. Cargos da equipa, o Xmas 26 e o Level 600 ficam de fora.' };
            }
            return { presente: `Cargo exclusivo <@&${cargo.id}>` };
        }
        case 'pet':
        case 'petMaximo':
            return detalhe ? { presente: `${prendas[escolha]} — ${(0, discord_js_1.escapeMarkdown)(detalhe)}` } : { erro: 'Indica qual é o pet.' };
        case 'moedas': {
            const quantidade = /^(?:[1-9]\d*|[1-9]\d{0,2}(?:\.\d{3})+|[1-9]\d{0,2}(?: \d{3})+)$/.test(detalhe)
                ? Number(detalhe.replace(/[. ]/g, '')) : 0;
            return quantidade > 0 && quantidade <= maximoMoedas ? { presente: `${numero.format(quantidade)} ${moeda}` }
                : { erro: 'Indica uma quantidade inteira entre 1 e 500.000 moedas.' };
        }
        case 'niveis': return { presente: `Todos os cargos de Level, exceto <@&${cargoLevel600}>` };
        case 'chicken': return { presente: prendas.chicken };
        default: return { erro: 'Escolhe apenas um dos presentes da lista.' };
    }
}
async function entregarCarta(guild, cartas) {
    const estado = await cartas.consultar();
    if (estado?.estado === 'enviada')
        return 'Já enviaste a tua única carta ao Pai Natal. 🎄';
    if (estado?.estado === 'a-enviar')
        return `A tua carta está guardada e aguarda confirmação de entrega. Referência: \`${estado.referencia}\`.`;
    const destino = await guild.channels.fetch(canalCartas, { force: true }).catch(() => null);
    const todos = destino?.permissionsFor(guild.roles.everyone);
    const participantes = destino?.permissionsFor(entrar_1.cargoParticipante);
    if (destino?.type !== discord_js_1.ChannelType.GuildText || !todos || todos.has(discord_js_1.PermissionFlagsBits.ViewChannel) ||
        participantes?.has(discord_js_1.PermissionFlagsBits.ViewChannel)) {
        return 'A tua carta está guardada, mas o canal privado está indisponível. Tenta novamente mais tarde.';
    }
    const carta = await cartas.reservarEnvio();
    if (!carta)
        return 'A tua carta já está registada. 🎄';
    try {
        const mensagem = await destino.send({
            embeds: [new discord_js_1.EmbedBuilder().setTitle('Carta para o Pai Natal').setColor(0xad6f40)
                    .addFields({ name: 'De', value: `<@${carta.membro}> (\`${carta.membro}\`)` }, { name: 'Presente pedido', value: carta.presente })
                    .setDescription(carta.texto).setFooter({ text: `Referência ${carta.referencia}` })],
            allowedMentions: { parse: [] }, nonce: carta.referencia, enforceNonce: true,
        });
        await cartas.confirmarEnvio(mensagem.id);
    }
    catch (erro) {
        if (erro instanceof discord_js_1.DiscordAPIError && [400, 401, 403, 404, 429].includes(erro.status)) {
            await cartas.reabrirEnvio();
            console.error('O Discord recusou o envio da carta.', carta.referencia, erro.code);
            return 'A tua carta está guardada. Abre o painel da carta e clica em **Verificar entrega** para tentar novamente.';
        }
        console.error('Entrega da carta por confirmar.', carta.referencia, erro instanceof Error ? erro.name : 'Erro');
        return `A tua carta está guardada e aguarda confirmação de entrega. Referência: \`${carta.referencia}\`.`;
    }
    return 'A tua carta foi enviada ao Pai Natal. 🎄';
}
async function submeterCarta(interacao) {
    if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(entrar_1.cargoParticipante)) {
        await interacao.reply({ content: 'Entra no evento antes de escreveres ao Pai Natal.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    await interacao.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
    const texto = interacao.fields.getTextInputValue('texto').trim();
    const escolhas = interacao.fields.getStringSelectValues('presente');
    if (!texto || escolhas.length !== 1) {
        await interacao.editReply('Escreve a tua carta e escolhe um único presente da lista.');
        return;
    }
    const detalhe = interacao.fields.getTextInputValue('detalhes')?.trim() ?? '';
    const pedido = await interpretarPresente(interacao.guild, escolhas[0], detalhe);
    if (pedido.erro || !pedido.presente) {
        await interacao.editReply(pedido.erro ?? 'Escolhe apenas um dos presentes da lista.');
        return;
    }
    const cartas = (0, cartas_1.abrirCarta)(interacao.guildId, interacao.user.id);
    if (!await cartas.guardar(interacao.id, pedido.presente, texto)) {
        await interacao.editReply('Já registaste a tua única carta. Abre o painel da carta e clica em **Verificar entrega**.');
        return;
    }
    await interacao.editReply(await entregarCarta(interacao.guild, cartas));
}
