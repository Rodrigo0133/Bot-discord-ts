"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.diaDoEvento = diaDoEvento;
const relogioLisboa = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
});
function diaDoEvento(data) {
    const partes = Object.fromEntries(relogioLisboa.formatToParts(data).map(({ type, value }) => [type, value]));
    const dia = `${partes.year}-${partes.month}-${partes.day}`;
    if (Number(partes.hour) >= 8)
        return dia;
    const anterior = new Date(`${dia}T00:00:00Z`);
    anterior.setUTCDate(anterior.getUTCDate() - 1);
    return anterior.toISOString().slice(0, 10);
}
