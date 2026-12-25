"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cargosAutorizadosAdicionarCenouras = void 0;
exports.temCargoAutorizado = temCargoAutorizado;
exports.quantidadeCenourasValida = quantidadeCenourasValida;
exports.calcularCenourasComBoost = calcularCenourasComBoost;
exports.cargosAutorizadosAdicionarCenouras = [
    '1542627361550508132',
    '1057024650837753939',
];
function temCargoAutorizado(cargos) {
    const atribuidos = new Set(cargos);
    return exports.cargosAutorizadosAdicionarCenouras.some(cargo => atribuidos.has(cargo));
}
function quantidadeCenourasValida(quantidade) {
    return Number.isSafeInteger(quantidade) && quantidade > 0;
}
function calcularCenourasComBoost(quantidade, temBoost) {
    return temBoost ? Math.floor(quantidade * 120 / 100) : quantidade;
}
