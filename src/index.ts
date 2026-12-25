import { ligarBaseDados, desligarBaseDados } from './db/ligacao';
import { loadEnvFile } from 'node:process';
import { Client, Events, GatewayIntentBits, MessageFlags, Partials } from 'discord.js';
import { acompanharMissoes } from './atividade-missoes';
import { formularioCarta, submeterCarta } from './buttons/carta';
import { formularioConversao, submeterConversao } from './buttons/converter';
import { responderAoBotao } from './buttons/painel';
import { comandoAdicionarCenouras, executarAdicionarCenouras } from './commands/add-carrots';
import { canalId, publicarPainel } from './painel';

import { botaoColher, canalPlantacao, criarPlantacao } from './buttons/plantacao';

const plantacao = criarPlantacao();
try {
  loadEnvFile();
} catch (erro) {
  if ((erro as NodeJS.ErrnoException).code !== 'ENOENT') throw erro;
}
const cliente = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent],
  partials: [Partials.Message, Partials.Reaction],
});
const iniciarMissoes = acompanharMissoes(cliente);
let servidorEvento: string | undefined;

cliente.once(Events.ClientReady, bot => {
  publicarPainel(bot).then(async servidor => {
    await plantacao.iniciar(bot);
    servidorEvento = servidor.id;
    iniciarMissoes(servidor);
    await servidor.commands.create(comandoAdicionarCenouras).catch(erro => {
      console.error('Falha ao registar /add-carrots.', erro);
    });
  }).catch(erro => {
    console.error('Falha ao iniciar o evento.', erro.message);
    cliente.destroy();
    void desligarBaseDados();
    process.exitCode = 1;
  });
});

cliente.on(Events.InteractionCreate, interacao => {
  if (interacao.isChatInputCommand()) {
    if (interacao.guildId === servidorEvento && interacao.commandName === comandoAdicionarCenouras.name) {
      executarAdicionarCenouras(interacao).catch(async erro => {
        console.error('Falha ao executar /add-carrots.', erro);
        const resposta = interacao.deferred || interacao.replied
          ? interacao.editReply('Não consegui executar o comando. Tenta novamente mais tarde.')
          : interacao.reply({ content: 'Não consegui executar o comando. Tenta novamente mais tarde.', flags: MessageFlags.Ephemeral });
        await resposta.catch(erroResposta => console.error('Falha ao responder ao comando.', erroResposta));
      });
    }
    return;
  }
  if (interacao.isModalSubmit() && interacao.channelId === canalId) {
    const submeter = interacao.customId === formularioConversao ? submeterConversao
      : interacao.customId === formularioCarta ? submeterCarta : null;
    if (!submeter) return;

    submeter(interacao).catch(async erro => {
      console.error('Falha ao processar o formulário.', interacao.id, erro instanceof Error ? erro.name : 'Erro');
      const content = interacao.customId === formularioCarta
        ? 'Não consegui confirmar o estado da carta. Volta a abrir **Escrever Carta**.'
        : 'Não consegui concluir o pedido. Consulta a tua Coleção antes de tentares novamente.';
      const resposta = interacao.deferred || interacao.replied
        ? interacao.editReply(content)
        : interacao.reply({ content, flags: MessageFlags.Ephemeral });
      await resposta.catch(erroResposta => console.error('Falha ao responder ao formulário.', erroResposta));
    });
    return;
  }
  if (!interacao.isButton()) return;
  if (interacao.channelId === canalPlantacao && interacao.customId === botaoColher) {
    plantacao.colher(interacao).catch(async erro => {
      console.error('Falha na colheita.', { interactionId: interacao.id, messageId: interacao.message.id }, erro);
      const resposta = interacao.deferred || interacao.replied
        ? interacao.editReply('Ocorreu um erro ao registar a colheita. Consulta a tua Coleção antes de tentares novamente.')
        : interacao.reply({ content: 'Ocorreu um erro ao registar a colheita. Tenta novamente mais tarde.', flags: MessageFlags.Ephemeral });
      await resposta.catch(erroResposta => console.error('Falha ao responder ao erro da colheita.', erroResposta));
    });
  } else if (interacao.channelId === canalId) {
    responderAoBotao(interacao).catch(async erro => {
      console.error('Falha ao responder ao botão.', erro);
      const resposta = interacao.deferred || interacao.replied
        ? interacao.editReply('Ocorreu um erro ao processar este botão. Tenta novamente mais tarde.')
        : interacao.reply({ content: 'Ocorreu um erro ao processar este botão. Tenta novamente mais tarde.', flags: MessageFlags.Ephemeral });
      await resposta.catch(erroResposta => console.error('Falha ao responder ao erro do botão.', erroResposta));
    });
  }
});

async function ligar() {
  await ligarBaseDados();
  await cliente.login(process.env.DISCORD_TOKEN);
}

ligar().catch(async erro => {
  await desligarBaseDados();
  console.error('Falha ao ligar o bot.', erro.message);
  process.exitCode = 1;
});
