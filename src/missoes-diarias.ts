import { createHash } from 'node:crypto';
import { diaDoEvento } from './dia-evento';

export const canalChatGeral = '1036720227678957698';
export const canalContador = '1203001922790101052';
export const canalEconomia = '1296974384061218827';
export const webhookEconomia = '1296974422200291440';
export const botCounting = '510016054391734273';
export const premioMissao = 1000;

export const missoes = {
  call: { texto: 'Passa 2 horas em call no PC. Estar em mute conta.', meta: 120 * 60_000 },
  natal: { texto: `Envia «Bom Natal» em <#${canalChatGeral}>.`, meta: 1 },
  economia: { texto: 'Faz `/work`, `/slut` e `/crime` no UnbelievaBoat.', meta: 3 },
  partilha: { texto: 'Partilha o ecrã em call durante 30 minutos.', meta: 30 * 60_000 },
  contador: { texto: `Envia 100 números aceites pelo Counting em <#${canalContador}>.`, meta: 100 },
  grupo: { texto: 'Entra numa call com pelo menos mais 3 pessoas.', meta: 1 },
};

export type Missao = keyof typeof missoes;
const tipos = Object.keys(missoes) as Missao[];

export function missaoDoMembro(membro: string, dia: string) {
  const sorteio = createHash('sha256').update(`${dia}:${membro}`).digest().readUInt32BE(0);
  return tipos[sorteio % tipos.length];
}

export function comandoDaEconomia(descricao: string) {
  const membro = /^\*\*User:\*\* <@!?(\d{17,20})>\s*$/m.exec(descricao)?.[1];
  const comando = /^\*\*Reason:\*\* (work|slut|crime) command\s*$/m.exec(descricao)?.[1];
  return membro && comando ? { membro, comando } : null;
}

export function dividirTempoDiario(inicio: number, fim: number) {
  const dia = diaDoEvento(new Date(inicio));
  const diaFinal = diaDoEvento(new Date(fim));
  if (dia === diaFinal) return [{ dia, inicio, fim }];

  // As amostras de voz têm menos de um minuto. Procura o limite das 08:00 entre ambas.
  let antes = inicio;
  let depois = fim;
  while (depois - antes > 1) {
    const meio = Math.floor((antes + depois) / 2);
    if (diaDoEvento(new Date(meio)) === dia) antes = meio;
    else depois = meio;
  }
  return [{ dia, inicio, fim: depois }, { dia: diaFinal, inicio: depois, fim }];
}
