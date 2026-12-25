"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canalId = void 0;
exports.criarPainel = criarPainel;
exports.publicarPainel = publicarPainel;
const node_path_1 = require("node:path");
const discord_js_1 = require("discord.js");
const painel_1 = require("./buttons/painel");
const plantacao_1 = require("./buttons/plantacao");
exports.canalId = '1569122754605744208';
function criarPainel(servidor) {
    const caixa = new discord_js_1.ContainerBuilder().setAccentColor(0xad6f40);
    const files = [];
    function adicionarImagem(nome, descricao) {
        const caminho = (0, node_path_1.join)(__dirname, '..', 'assets', nome);
        files.push(new discord_js_1.AttachmentBuilder(caminho, { name: nome }));
        caixa.addMediaGalleryComponents(galeria => galeria.addItems(item => item.setURL(`attachment://${nome}`).setDescription(descricao)));
    }
    caixa.addTextDisplayComponents(texto => texto.setContent('# LCNXMAS: Evento de Natal 2026\nParticipa no **Evento de Natal da LCN**. Recolhe **cenouras** para comprar recursos, incluindo o **novo cargo de Natal**.'));
    adicionarImagem('LCNXMAS_banner.png', 'LCNXMAS — Evento de Natal 2026');
    for (const [indice, opcao] of painel_1.opcoes.entries()) {
        if (indice === 4) {
            adicionarImagem('Divisor_Natalicio_com_Azevinho_e_Luzes.png', 'Faixa de Natal com luzes e azevinho');
        }
        caixa.addSectionComponents(secao => secao
            .addTextDisplayComponents(texto => texto.setContent(`${opcao.icone} **${indice + 1}º · ${opcao.titulo}**\n${opcao.descricao}`))
            .setButtonAccessory(botao => {
            botao.setLabel(opcao.botao).setEmoji(typeof opcao.emoji === 'string' ? { name: opcao.emoji } : opcao.emoji);
            if (opcao.id === 'plantacao') {
                return botao.setStyle(discord_js_1.ButtonStyle.Link).setURL(`https://discord.com/channels/${servidor}/${plantacao_1.canalPlantacao}`);
            }
            return botao.setCustomId((0, painel_1.idBotao)(opcao.id)).setStyle(opcao.estilo);
        }));
    }
    return { components: [caixa], flags: discord_js_1.MessageFlags.IsComponentsV2, files, allowedMentions: { parse: [] } };
}
async function procurarPainel(canal, botId) {
    let before;
    do {
        const mensagens = await canal.messages.fetch({ limit: 100, before, cache: false });
        const painel = mensagens.find(msg => msg.author.id === botId && msg.components.some(caixa => caixa.type === discord_js_1.ComponentType.Container && caixa.components.some(secao => secao.type === discord_js_1.ComponentType.Section &&
            secao.accessory.type === discord_js_1.ComponentType.Button &&
            secao.accessory.customId === (0, painel_1.idBotao)('entrar'))));
        if (painel || mensagens.size < 100)
            return painel;
        before = mensagens.lastKey();
    } while (before);
}
async function publicarPainel(cliente) {
    const canal = await cliente.channels.fetch(exports.canalId);
    if (canal?.type !== discord_js_1.ChannelType.GuildText)
        throw new Error('Canal de texto do evento indisponível.');
    const anterior = await procurarPainel(canal, cliente.user.id);
    const painel = criarPainel(canal.guildId);
    const mensagem = anterior
        ? await anterior.edit({ ...painel, attachments: [] })
        : await canal.send(painel);
    console.log(`Painel disponível em ${mensagem.url}`);
    return canal.guild;
}
