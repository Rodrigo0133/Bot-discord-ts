"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ligacao_1 = require("./db/ligacao");
const node_process_1 = require("node:process");
const discord_js_1 = require("discord.js");
const atividade_missoes_1 = require("./atividade-missoes");
const carta_1 = require("./buttons/carta");
const converter_1 = require("./buttons/converter");
const painel_1 = require("./buttons/painel");
const add_carrots_1 = require("./commands/add-carrots");
const painel_2 = require("./painel");
const plantacao_1 = require("./buttons/plantacao");
const plantacao = (0, plantacao_1.criarPlantacao)();
try {
    (0, node_process_1.loadEnvFile)();
}
catch (erro) {
    if (erro.code !== 'ENOENT')
        throw erro;
}
const cliente = new discord_js_1.Client({
    intents: [discord_js_1.GatewayIntentBits.Guilds, discord_js_1.GatewayIntentBits.GuildMembers, discord_js_1.GatewayIntentBits.GuildPresences,
        discord_js_1.GatewayIntentBits.GuildVoiceStates, discord_js_1.GatewayIntentBits.GuildMessages, discord_js_1.GatewayIntentBits.GuildMessageReactions,
        discord_js_1.GatewayIntentBits.MessageContent],
    partials: [discord_js_1.Partials.Message, discord_js_1.Partials.Reaction],
});
const iniciarMissoes = (0, atividade_missoes_1.acompanharMissoes)(cliente);
let servidorEvento;
cliente.once(discord_js_1.Events.ClientReady, bot => {
    (0, painel_2.publicarPainel)(bot).then(async (servidor) => {
        servidorEvento = servidor.id;
        // O painel já pode receber cliques mesmo que a Plantação esteja indisponível.
        void plantacao.iniciar(bot).catch(erro => {
            console.error('Falha ao iniciar a Plantação.', erro.message);
        });
        iniciarMissoes(servidor);
        await servidor.commands.create(add_carrots_1.comandoAdicionarCenouras).catch(erro => {
            console.error('Falha ao registar /add-carrots.', erro);
        });
    }).catch(erro => {
        // As mensagens anteriores continuam a pertencer ao bot e os botões mantêm-se ativos.
        console.error('Falha ao atualizar o painel ou iniciar o evento.', erro.message);
    });
});
cliente.on(discord_js_1.Events.InteractionCreate, interacao => {
    if (interacao.isChatInputCommand()) {
        if (interacao.guildId === servidorEvento && interacao.commandName === add_carrots_1.comandoAdicionarCenouras.name) {
            (0, add_carrots_1.executarAdicionarCenouras)(interacao).catch(async (erro) => {
                console.error('Falha ao executar /add-carrots.', erro);
                const resposta = interacao.deferred || interacao.replied
                    ? interacao.editReply('Não consegui executar o comando. Tenta novamente mais tarde.')
                    : interacao.reply({ content: 'Não consegui executar o comando. Tenta novamente mais tarde.', flags: discord_js_1.MessageFlags.Ephemeral });
                await resposta.catch(erroResposta => console.error('Falha ao responder ao comando.', erroResposta));
            });
        }
        return;
    }
    if (interacao.isModalSubmit() && interacao.channelId === painel_2.canalId) {
        const submeter = interacao.customId === converter_1.formularioConversao ? converter_1.submeterConversao
            : interacao.customId === carta_1.formularioCarta ? carta_1.submeterCarta : null;
        if (!submeter)
            return;
        submeter(interacao).catch(async (erro) => {
            console.error('Falha ao processar o formulário.', interacao.id, erro instanceof Error ? erro.name : 'Erro');
            const content = interacao.customId === carta_1.formularioCarta
                ? 'Não consegui confirmar o estado da carta. Volta a abrir o painel da carta.'
                : 'Não consegui concluir o pedido. Consulta a tua Coleção antes de tentares novamente.';
            const resposta = interacao.deferred || interacao.replied
                ? interacao.editReply(content)
                : interacao.reply({ content, flags: discord_js_1.MessageFlags.Ephemeral });
            await resposta.catch(erroResposta => console.error('Falha ao responder ao formulário.', erroResposta));
        });
        return;
    }
    if (!interacao.isButton())
        return;
    if (interacao.channelId === plantacao_1.canalPlantacao && interacao.customId === plantacao_1.botaoColher) {
        plantacao.colher(interacao).catch(erro => {
            // O crédito pode já ter sido registado mesmo que a primeira resposta falhe.
            console.error('Falha inesperada ao processar o botão de colheita.', {
                interactionId: interacao.id,
                messageId: interacao.message.id,
            }, erro);
        });
    }
    else if (interacao.channelId === painel_2.canalId) {
        (0, painel_1.responderAoBotao)(interacao).catch(async (erro) => {
            console.error('Falha ao responder ao botão.', interacao.customId, erro?.code ?? erro?.name);
            const resposta = interacao.deferred || interacao.replied
                ? interacao.editReply('Ocorreu um erro ao processar este botão. Tenta novamente mais tarde.')
                : interacao.reply({ content: 'Ocorreu um erro ao processar este botão. Tenta novamente mais tarde.', flags: discord_js_1.MessageFlags.Ephemeral });
            await resposta.catch(erroResposta => console.error('Falha ao responder ao erro do botão.', erroResposta));
        });
    }
    else if (servidorEvento && interacao.guildId === servidorEvento && interacao.customId.startsWith('lcnxmas26:')) {
        void interacao.reply({
            content: `Usa o painel de Natal em <#${painel_2.canalId}>.`,
            flags: discord_js_1.MessageFlags.Ephemeral,
        }).catch(erro => console.error('Falha ao indicar o canal do painel.', erro.code));
    }
});
async function ligar() {
    await (0, ligacao_1.ligarBaseDados)();
    await cliente.login(process.env.DISCORD_TOKEN);
}
ligar().catch(async (erro) => {
    await (0, ligacao_1.desligarBaseDados)();
    console.error('Falha ao ligar o bot.', erro.message);
    process.exitCode = 1;
});
