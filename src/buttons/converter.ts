import {
  LabelBuilder, MessageFlags, ModalBuilder, TextInputBuilder, TextInputStyle,
  type ButtonInteraction, type ModalSubmitInteraction,
} from 'discord.js';
import { abrirConversoes } from '../db/colheitas';
import { cargoParticipante } from './entrar';
import { canalPlantacao } from './plantacao';

export const formularioConversao = 'lcnxmas26:converter:formulario';
const campoQuantidade = 'cenouras';
const moedasPorCenoura = 100;
const relogioLisboa = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
});

export function diaDeConversao(data: Date) {
  const partes = Object.fromEntries(relogioLisboa.formatToParts(data).map(({ type, value }) => [type, value]));
  const dia = `${partes.year}-${partes.month}-${partes.day}`;
  if (Number(partes.hour) >= 8) return dia;

  const anterior = new Date(`${dia}T00:00:00Z`);
  anterior.setUTCDate(anterior.getUTCDate() - 1);
  return anterior.toISOString().slice(0, 10);
}

export async function abrirFormularioConversao(interacao: ButtonInteraction) {
  if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(cargoParticipante)) {
    await interacao.reply({ content: 'Entra no evento antes de converter moedas.', flags: MessageFlags.Ephemeral });
    return;
  }

  const quantidade = new TextInputBuilder().setCustomId(campoQuantidade).setStyle(TextInputStyle.Short)
    .setRequired(true).setMaxLength(4).setPlaceholder('Ex.: 100');
  const formulario = new ModalBuilder().setCustomId(formularioConversao).setTitle('Converter Moedas')
    .addLabelComponents(new LabelBuilder().setLabel('Quantas cenouras queres receber?')
      .setDescription('Cada cenoura custa 100 moedas da carteira do UnbelievaBoat.').setTextInputComponent(quantidade));
  await interacao.showModal(formulario);
}

export async function submeterConversao(interacao: ModalSubmitInteraction) {
  if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(cargoParticipante)) {
    await interacao.reply({ content: 'Entra no evento antes de converter moedas.', flags: MessageFlags.Ephemeral });
    return;
  }

  const entrada = interacao.fields.getTextInputValue(campoQuantidade).trim();
  if (!/^[1-9]\d{0,3}$/.test(entrada)) {
    await interacao.reply({ content: 'Indica um número inteiro positivo de cenouras.', flags: MessageFlags.Ephemeral });
    return;
  }

  await interacao.deferReply({ flags: MessageFlags.Ephemeral });
  const token = process.env.UNB_API_TOKEN?.trim();
  if (!token) {
    await interacao.editReply('A conversão está indisponível. Avisa a equipa do servidor.');
    return;
  }

  const { id, guildId, user } = interacao;
  const quantidade = Number(entrada);
  const custo = quantidade * moedasPorCenoura;
  const agora = new Date();
  const dia = diaDeConversao(agora);
  const conversoes = abrirConversoes(canalPlantacao, user.id);
  const url = `https://unbelievaboat.com/api/v1/guilds/${guildId}/users/${user.id}`;
  const headers = { Authorization: token };

  async function creditar(idConversao: string, cenouras: number) {
    const creditada = await conversoes.concluir(idConversao);
    const texto = creditada
      ? `Converteste **${cenouras * moedasPorCenoura} moedas** em **${cenouras} cenouras**. 🥕`
      : `O crédito da conversão está pendente. Referência: \`${idConversao}\`.`;
    await interacao.editReply(texto);
  }

  if (!await conversoes.reservar(id, dia, quantidade, agora)) {
    const { registo, limite } = await conversoes.consultar();
    const pendente = registo?.pendente;
    if (pendente?.estado === 'debitada') {
      await creditar(pendente.id, pendente.quantidade);
      return;
    }
    const restantes = limite - (registo?.dia === dia ? registo.usadas ?? 0 : 0);
    if (pendente?.estado === 'a-debitar') {
      await interacao.editReply(`Há uma conversão em processamento ou por confirmar. Se persistir, indica à equipa a referência \`${pendente.id}\`.`);
    } else if (pendente?.estado === 'reservada' && pendente.expira && pendente.expira > agora) {
      await interacao.editReply('Já tens uma conversão em curso.');
    } else if (quantidade > restantes) {
      await interacao.editReply(`Ainda podes converter **${restantes} cenouras**. O limite renova às 08:00, hora de Lisboa.`);
    } else {
      await interacao.editReply('Não foi possível iniciar esta conversão. Consulta o teu saldo ou abre novamente o formulário.');
    }
    return;
  }

  let carteira: number;
  try {
    const resposta = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(8_000) });
    if (!resposta.ok) throw new Error(`UnbelievaBoat devolveu HTTP ${resposta.status}.`);
    const { cash } = await resposta.json() as { cash?: unknown };
    if (typeof cash !== 'number' || !Number.isSafeInteger(cash)) throw new Error('Saldo da carteira inválido.');
    carteira = cash;
  } catch (erro) {
    await conversoes.cancelar(id, 'reservada');
    console.error('Falha ao consultar a carteira no UnbelievaBoat.', erro);
    await interacao.editReply('Não consegui consultar a tua carteira. Tenta novamente daqui a pouco.');
    return;
  }
  if (carteira < custo) {
    await conversoes.cancelar(id, 'reservada');
    await interacao.editReply(`Precisas de **${custo} moedas** na carteira para esta conversão. Tens **${carteira} moedas**.`);
    return;
  }
  if (!await conversoes.iniciarDebito(id)) {
    await interacao.editReply('A reserva expirou. Abre novamente o formulário.');
    return;
  }

  try {
    const resposta = await fetch(url, {
      method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, redirect: 'error',
      body: JSON.stringify({ cash: -custo, reason: `LCNXMAS · ${quantidade} cenouras · ${id}` }),
      signal: AbortSignal.timeout(8_000),
    });
    if (resposta.ok) {
      await conversoes.confirmarDebito(id);
    } else if ([400, 401, 403, 404, 422, 429].includes(resposta.status)) {
      await conversoes.cancelar(id, 'a-debitar');
      await interacao.editReply('O UnbelievaBoat recusou o débito. Tenta novamente daqui a pouco.');
      return;
    } else {
      throw new Error(`UnbelievaBoat devolveu HTTP ${resposta.status}.`);
    }
  } catch (erro) {
    console.error('Débito do UnbelievaBoat por confirmar.', id, erro);
    await interacao.editReply(`Não consegui confirmar o débito. Indica à equipa a referência \`${id}\`.`);
    return;
  }

  await creditar(id, quantidade);
}
