export const cargosAutorizadosAdicionarCenouras = [
  '1542627361550508132',
  '1057024650837753939',
] as const;

export function temCargoAutorizado(cargos: Iterable<string>) {
  const atribuidos = new Set(cargos);
  return cargosAutorizadosAdicionarCenouras.some(cargo => atribuidos.has(cargo));
}

export function quantidadeCenourasValida(quantidade: number) {
  return Number.isSafeInteger(quantidade) && quantidade > 0;
}

export function calcularCenourasComBoost(quantidade: number, temBoost: boolean) {
  return temBoost ? Math.floor(quantidade * 120 / 100) : quantidade;
}
