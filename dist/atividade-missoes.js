"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acompanharMissoes = acompanharMissoes;
const discord_js_1 = require("discord.js");
const entrar_1 = require("./buttons/entrar");
const plantacao_1 = require("./buttons/plantacao");
const colheitas_1 = require("./db/colheitas");
const dia_evento_1 = require("./dia-evento");
const missoes_diarias_1 = require("./missoes-diarias");
function participante(membro) {
    return Boolean(membro && !membro.user.bot && membro.roles.cache.has(entrar_1.cargoParticipante));
}
async function registarMensagem(mensagem, servidor) {
    const dia = (0, dia_evento_1.diaDoEvento)(mensagem.createdAt);
    if (dia !== (0, dia_evento_1.diaDoEvento)(new Date()))
        return;
    if (mensagem.channelId === missoes_diarias_1.canalChatGeral && participante(mensagem.member) &&
        mensagem.content.trim().toLowerCase() === 'bom natal') {
        await (0, colheitas_1.registarProgressoMissao)(plantacao_1.canalPlantacao, mensagem.author.id, dia, 'natal', mensagem.id);
    }
    if (mensagem.channelId !== missoes_diarias_1.canalEconomia || mensagem.webhookId !== missoes_diarias_1.webhookEconomia)
        return;
    for (const embed of mensagem.embeds) {
        const comando = (0, missoes_diarias_1.comandoDaEconomia)(embed.description ?? '');
        if (!comando || (0, missoes_diarias_1.missaoDoMembro)(comando.membro, dia) !== 'economia')
            continue;
        const membro = await servidor.members.fetch(comando.membro).catch(() => null);
        if (participante(membro)) {
            await (0, colheitas_1.registarProgressoMissao)(plantacao_1.canalPlantacao, membro.id, dia, 'economia', comando.comando);
        }
    }
}
function acompanharMissoes(cliente) {
    let servidor;
    let vozAnterior = new Map();
    let instanteAnterior;
    let fila = Promise.resolve();
    let diaConcluidas = '';
    const concluidas = new Set();
    const falha = (erro) => console.error('Falha ao guardar o progresso das missões diárias.', erro);
    function atualizarVoz() {
        if (!servidor?.available || !cliente.isReady())
            return;
        const guild = servidor;
        const agora = Date.now();
        const diaAtual = (0, dia_evento_1.diaDoEvento)(new Date(agora));
        const grupos = new Map();
        const emVoz = new Map();
        for (const voz of guild.voiceStates.cache.values()) {
            const membro = voz.member;
            if (!voz.channelId || !membro || membro.user.bot)
                continue;
            grupos.set(voz.channelId, (grupos.get(voz.channelId) ?? 0) + 1);
            if (!participante(membro))
                continue;
            const desktop = membro.presence?.clientStatus?.desktop;
            emVoz.set(membro.id, {
                canal: voz.channelId,
                call: voz.channelId !== guild.afkChannelId && (desktop === 'online' || desktop === 'dnd'),
                partilha: voz.streaming === true,
            });
        }
        const anterior = vozAnterior;
        const inicio = instanteAnterior;
        vozAnterior = emVoz;
        instanteAnterior = agora;
        // Uma pausa longa do processo não serve de prova de atividade nesse intervalo.
        const periodos = inicio !== undefined && agora > inicio && agora - inicio <= 30_000
            ? (0, missoes_diarias_1.dividirTempoDiario)(inicio, agora) : [];
        fila = fila.then(async () => {
            if (diaConcluidas !== diaAtual) {
                diaConcluidas = diaAtual;
                concluidas.clear();
            }
            async function registar(id, dia, tipo, atividade) {
                if ((dia === diaAtual && concluidas.has(id)) || !participante(guild.members.cache.get(id)))
                    return;
                const concluida = await (0, colheitas_1.registarProgressoMissao)(plantacao_1.canalPlantacao, id, dia, tipo, atividade);
                if (concluida && dia === diaAtual)
                    concluidas.add(id);
            }
            for (const periodo of periodos) {
                if (periodo.inicio === periodo.fim)
                    continue;
                await Promise.all(Array.from(anterior, ([id, elegivel]) => {
                    const tipo = (0, missoes_diarias_1.missaoDoMembro)(id, periodo.dia);
                    return (tipo === 'call' || tipo === 'partilha') && elegivel[tipo]
                        ? registar(id, periodo.dia, tipo, periodo) : undefined;
                }));
            }
            await Promise.all(Array.from(emVoz, ([id, voz]) => {
                return (grupos.get(voz.canal) ?? 0) >= 4 && (0, missoes_diarias_1.missaoDoMembro)(id, diaAtual) === 'grupo'
                    ? registar(id, diaAtual, 'grupo', 'grupo') : undefined;
            }));
        }).catch(falha);
    }
    cliente.on(discord_js_1.Events.MessageCreate, mensagem => {
        if (servidor && mensagem.guildId === servidor.id &&
            (mensagem.channelId === missoes_diarias_1.canalChatGeral || mensagem.channelId === missoes_diarias_1.canalEconomia)) {
            void registarMensagem(mensagem, servidor).catch(falha);
        }
    });
    cliente.on(discord_js_1.Events.MessageReactionAdd, (reacao, autor) => {
        const guild = servidor;
        if (!guild || autor.id !== missoes_diarias_1.botCounting || reacao.emoji.name !== '✅' || reacao.message.channelId !== missoes_diarias_1.canalContador ||
            reacao.message.guildId !== guild.id)
            return;
        void (async () => {
            const mensagem = reacao.message.partial ? await reacao.message.fetch() : reacao.message;
            const dia = (0, dia_evento_1.diaDoEvento)(mensagem.createdAt);
            if (mensagem.author.bot || dia !== (0, dia_evento_1.diaDoEvento)(new Date()) || (0, missoes_diarias_1.missaoDoMembro)(mensagem.author.id, dia) !== 'contador')
                return;
            const membro = mensagem.member ?? await guild.members.fetch(mensagem.author.id).catch(() => null);
            if (participante(membro)) {
                await (0, colheitas_1.registarProgressoMissao)(plantacao_1.canalPlantacao, membro.id, dia, 'contador', mensagem.id);
            }
        })().catch(falha);
    });
    cliente.on(discord_js_1.Events.VoiceStateUpdate, (_anterior, voz) => {
        if (voz.guild.id === servidor?.id)
            atualizarVoz();
    });
    cliente.on(discord_js_1.Events.PresenceUpdate, (_anterior, presenca) => {
        if (presenca.guild?.id === servidor?.id && presenca.member?.voice.channelId)
            atualizarVoz();
    });
    cliente.on(discord_js_1.Events.GuildMemberUpdate, (_anterior, membro) => {
        if (membro.guild.id === servidor?.id && membro.voice.channelId)
            atualizarVoz();
    });
    cliente.on(discord_js_1.Events.ShardDisconnect, (_evento, id) => {
        if (servidor?.shardId === id) {
            vozAnterior.clear();
            instanteAnterior = undefined;
        }
    });
    return (guild) => {
        servidor = guild;
        atualizarVoz();
        setInterval(atualizarVoz, 15_000).unref();
    };
}
