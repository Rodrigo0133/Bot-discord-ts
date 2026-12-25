"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.missoes = exports.premioMissao = exports.botCounting = exports.webhookEconomia = exports.canalEconomia = exports.canalContador = exports.canalChatGeral = void 0;
exports.missaoDoMembro = missaoDoMembro;
exports.comandoDaEconomia = comandoDaEconomia;
exports.dividirTempoDiario = dividirTempoDiario;
const node_crypto_1 = require("node:crypto");
const dia_evento_1 = require("./dia-evento");
exports.canalChatGeral = '1036720227678957698';
exports.canalContador = '1203001922790101052';
exports.canalEconomia = '1296974384061218827';
exports.webhookEconomia = '1296974422200291440';
exports.botCounting = '510016054391734273';
exports.premioMissao = 1000;
exports.missoes = {
    call: { texto: 'Passa 2 horas em call no PC. Estar em mute conta.', meta: 120 * 60_000 },
    natal: { texto: `Envia «Bom Natal» em <#${exports.canalChatGeral}>.`, meta: 1 },
    economia: { texto: 'Faz `/work`, `/slut` e `/crime` no UnbelievaBoat.', meta: 3 },
    partilha: { texto: 'Partilha o ecrã em call durante 30 minutos.', meta: 30 * 60_000 },
    contador: { texto: `Envia 100 números aceites pelo Counting em <#${exports.canalContador}>.`, meta: 100 },
    grupo: { texto: 'Entra numa call com pelo menos mais 3 pessoas.', meta: 1 },
};
const tipos = Object.keys(exports.missoes);
function missaoDoMembro(membro, dia) {
    const sorteio = (0, node_crypto_1.createHash)('sha256').update(`${dia}:${membro}`).digest().readUInt32BE(0);
    return tipos[sorteio % tipos.length];
}
function comandoDaEconomia(descricao) {
    const membro = /^\*\*User:\*\* <@!?(\d{17,20})>\s*$/m.exec(descricao)?.[1];
    const comando = /^\*\*Reason:\*\* (work|slut|crime) command\s*$/m.exec(descricao)?.[1];
    return membro && comando ? { membro, comando } : null;
}
function dividirTempoDiario(inicio, fim) {
    const dia = (0, dia_evento_1.diaDoEvento)(new Date(inicio));
    const diaFinal = (0, dia_evento_1.diaDoEvento)(new Date(fim));
    if (dia === diaFinal)
        return [{ dia, inicio, fim }];
    // As amostras de voz têm menos de um minuto. Procura o limite das 08:00 entre ambas.
    let antes = inicio;
    let depois = fim;
    while (depois - antes > 1) {
        const meio = Math.floor((antes + depois) / 2);
        if ((0, dia_evento_1.diaDoEvento)(new Date(meio)) === dia)
            antes = meio;
        else
            depois = meio;
    }
    return [{ dia, inicio, fim: depois }, { dia: diaFinal, inicio: depois, fim }];
}
