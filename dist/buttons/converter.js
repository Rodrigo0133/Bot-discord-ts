"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formularioConversao = void 0;
exports.abrirFormularioConversao = abrirFormularioConversao;
exports.submeterConversao = submeterConversao;
const discord_js_1 = require("discord.js");
const cenoura_1 = require("../cenoura");
const colheitas_1 = require("../db/colheitas");
const dia_evento_1 = require("../dia-evento");
const entrar_1 = require("./entrar");
const plantacao_1 = require("./plantacao");
exports.formularioConversao = 'lcnxmas26:converter:formulario';
const campoQuantidade = 'cenouras';
const moedasPorCenoura = 100;
async function abrirFormularioConversao(interacao) {
    if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(entrar_1.cargoParticipante)) {
        await interacao.reply({ content: 'Entra no evento antes de converter moedas.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    const quantidade = new discord_js_1.TextInputBuilder().setCustomId(campoQuantidade).setStyle(discord_js_1.TextInputStyle.Short)
        .setRequired(true).setMaxLength(4).setPlaceholder('Ex.: 100');
    const formulario = new discord_js_1.ModalBuilder().setCustomId(exports.formularioConversao).setTitle('Converter Moedas')
        .addLabelComponents(new discord_js_1.LabelBuilder().setLabel('Quantas cenouras queres receber?')
        .setDescription('Cada cenoura custa 100 moedas da carteira do UnbelievaBoat.').setTextInputComponent(quantidade));
    await interacao.showModal(formulario);
}
async function submeterConversao(interacao) {
    if (!interacao.inCachedGuild() || !interacao.member.roles.cache.has(entrar_1.cargoParticipante)) {
        await interacao.reply({ content: 'Entra no evento antes de converter moedas.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    const entrada = interacao.fields.getTextInputValue(campoQuantidade).trim();
    if (!/^[1-9]\d{0,3}$/.test(entrada)) {
        await interacao.reply({ content: 'Indica um número inteiro positivo de cenouras.', flags: discord_js_1.MessageFlags.Ephemeral });
        return;
    }
    await interacao.deferReply({ flags: discord_js_1.MessageFlags.Ephemeral });
    const token = process.env.UNB_API_TOKEN?.trim();
    if (!token) {
        await interacao.editReply('A conversão está indisponível. Avisa a equipa do servidor.');
        return;
    }
    const { id, guildId, user } = interacao;
    const quantidade = Number(entrada);
    const custo = quantidade * moedasPorCenoura;
    const agora = new Date();
    const dia = (0, dia_evento_1.diaDoEvento)(agora);
    const conversoes = (0, colheitas_1.abrirConversoes)(plantacao_1.canalPlantacao, user.id);
    const url = `https://unbelievaboat.com/api/v1/guilds/${guildId}/users/${user.id}`;
    const headers = { Authorization: token };
    async function creditar(idConversao, cenouras) {
        const creditada = await conversoes.concluir(idConversao);
        const texto = creditada
            ? `Converteste **${cenouras * moedasPorCenoura} moedas** em **${cenouras} cenouras**. ${cenoura_1.emojiCenoura}`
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
        }
        else if (pendente?.estado === 'reservada' && pendente.expira && pendente.expira > agora) {
            await interacao.editReply('Já tens uma conversão em curso.');
        }
        else if (quantidade > restantes) {
            await interacao.editReply(`Ainda podes converter **${restantes} cenouras**. O limite renova às 08:00, hora de Lisboa.`);
        }
        else {
            await interacao.editReply('Não foi possível iniciar esta conversão. Consulta o teu saldo ou abre novamente o formulário.');
        }
        return;
    }
    let carteira;
    try {
        const resposta = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(8_000) });
        if (!resposta.ok)
            throw new Error(`UnbelievaBoat devolveu HTTP ${resposta.status}.`);
        const { cash } = await resposta.json();
        if (typeof cash !== 'number' || !Number.isSafeInteger(cash))
            throw new Error('Saldo da carteira inválido.');
        carteira = cash;
    }
    catch (erro) {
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
        }
        else if ([400, 401, 403, 404, 422, 429].includes(resposta.status)) {
            await conversoes.cancelar(id, 'a-debitar');
            await interacao.editReply('O UnbelievaBoat recusou o débito. Tenta novamente daqui a pouco.');
            return;
        }
        else {
            throw new Error(`UnbelievaBoat devolveu HTTP ${resposta.status}.`);
        }
    }
    catch (erro) {
        console.error('Débito do UnbelievaBoat por confirmar.', id, erro);
        await interacao.editReply(`Não consegui confirmar o débito. Indica à equipa a referência \`${id}\`.`);
        return;
    }
    await creditar(id, quantidade);
}
