import { Events, type Client, type Guild, type GuildMember, type Message } from 'discord.js';
import { cargoParticipante } from './buttons/entrar';
import { canalPlantacao } from './buttons/plantacao';
import { registarProgressoMissao } from './db/colheitas';
import { diaDoEvento } from './dia-evento';
import {
  botCounting, canalChatGeral, canalContador, canalEconomia, comandoDaEconomia, dividirTempoDiario,
  missaoDoMembro, webhookEconomia, type Missao,
} from './missoes-diarias';

function participante(membro: GuildMember | null | undefined): membro is GuildMember {
  return Boolean(membro && !membro.user.bot && membro.roles.cache.has(cargoParticipante));
}

async function registarMensagem(mensagem: Message, servidor: Guild) {
  const dia = diaDoEvento(mensagem.createdAt);
  if (dia !== diaDoEvento(new Date())) return;

  if (mensagem.channelId === canalChatGeral && participante(mensagem.member) &&
      mensagem.content.trim().toLowerCase() === 'bom natal') {
    await registarProgressoMissao(canalPlantacao, mensagem.author.id, dia, 'natal', mensagem.id);
  }
  if (mensagem.channelId !== canalEconomia || mensagem.webhookId !== webhookEconomia) return;

  for (const embed of mensagem.embeds) {
    const comando = comandoDaEconomia(embed.description ?? '');
    if (!comando || missaoDoMembro(comando.membro, dia) !== 'economia') continue;
    const membro = await servidor.members.fetch(comando.membro).catch(() => null);
    if (participante(membro)) {
      await registarProgressoMissao(canalPlantacao, membro.id, dia, 'economia', comando.comando);
    }
  }
}

export function acompanharMissoes(cliente: Client) {
  let servidor: Guild | undefined;
  let vozAnterior = new Map<string, { call: boolean; partilha: boolean }>();
  let instanteAnterior: number | undefined;
  let fila = Promise.resolve();
  let diaConcluidas = '';
  const concluidas = new Set<string>();

  const falha = (erro: unknown) => console.error('Falha ao guardar o progresso das missões diárias.', erro);

  function atualizarVoz() {
    if (!servidor?.available || !cliente.isReady()) return;
    const guild: Guild = servidor;

    const agora = Date.now();
    const diaAtual = diaDoEvento(new Date(agora));
    const grupos = new Map<string, number>();
    const emVoz = new Map<string, { canal: string; call: boolean; partilha: boolean }>();
    for (const voz of guild.voiceStates.cache.values()) {
      const membro = voz.member;
      if (!voz.channelId || !membro || membro.user.bot) continue;
      grupos.set(voz.channelId, (grupos.get(voz.channelId) ?? 0) + 1);
      if (!participante(membro)) continue;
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
      ? dividirTempoDiario(inicio, agora) : [];

    fila = fila.then(async () => {
      if (diaConcluidas !== diaAtual) {
        diaConcluidas = diaAtual;
        concluidas.clear();
      }
      async function registar(id: string, dia: string, tipo: Missao, atividade: string | { inicio: number; fim: number }) {
        if ((dia === diaAtual && concluidas.has(id)) || !participante(guild.members.cache.get(id))) return;
        const concluida = await registarProgressoMissao(canalPlantacao, id, dia, tipo, atividade);
        if (concluida && dia === diaAtual) concluidas.add(id);
      }

      for (const periodo of periodos) {
        if (periodo.inicio === periodo.fim) continue;
        await Promise.all(Array.from(anterior, ([id, elegivel]) => {
          const tipo = missaoDoMembro(id, periodo.dia);
          return (tipo === 'call' || tipo === 'partilha') && elegivel[tipo]
            ? registar(id, periodo.dia, tipo, periodo) : undefined;
        }));
      }
      await Promise.all(Array.from(emVoz, ([id, voz]) => {
        return (grupos.get(voz.canal) ?? 0) >= 4 && missaoDoMembro(id, diaAtual) === 'grupo'
          ? registar(id, diaAtual, 'grupo', 'grupo') : undefined;
      }));
    }).catch(falha);
  }

  cliente.on(Events.MessageCreate, mensagem => {
    if (servidor && mensagem.guildId === servidor.id &&
        (mensagem.channelId === canalChatGeral || mensagem.channelId === canalEconomia)) {
      void registarMensagem(mensagem, servidor).catch(falha);
    }
  });

  cliente.on(Events.MessageReactionAdd, (reacao, autor) => {
    const guild = servidor;
    if (!guild || autor.id !== botCounting || reacao.emoji.name !== '✅' || reacao.message.channelId !== canalContador ||
        reacao.message.guildId !== guild.id) return;
    void (async () => {
      const mensagem = reacao.message.partial ? await reacao.message.fetch() : reacao.message;
      const dia = diaDoEvento(mensagem.createdAt);
      if (mensagem.author.bot || dia !== diaDoEvento(new Date()) || missaoDoMembro(mensagem.author.id, dia) !== 'contador') return;

      const membro = mensagem.member ?? await guild.members.fetch(mensagem.author.id).catch(() => null);
      if (participante(membro)) {
        await registarProgressoMissao(canalPlantacao, membro.id, dia, 'contador', mensagem.id);
      }
    })().catch(falha);
  });

  cliente.on(Events.VoiceStateUpdate, (_anterior, voz) => {
    if (voz.guild.id === servidor?.id) atualizarVoz();
  });
  cliente.on(Events.PresenceUpdate, (_anterior, presenca) => {
    if (presenca.guild?.id === servidor?.id && presenca.member?.voice.channelId) atualizarVoz();
  });
  cliente.on(Events.GuildMemberUpdate, (_anterior, membro) => {
    if (membro.guild.id === servidor?.id && membro.voice.channelId) atualizarVoz();
  });
  cliente.on(Events.ShardDisconnect, (_evento, id) => {
    if (servidor?.shardId === id) {
      vozAnterior.clear();
      instanteAnterior = undefined;
    }
  });

  return (guild: Guild) => {
    servidor = guild;
    atualizarVoz();
    setInterval(atualizarVoz, 15_000).unref();
  };
}
