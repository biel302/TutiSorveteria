import { curta, FUSO } from "./hora.ts";
import type { Loja } from "./loja.ts";

/** Saída para entregas, em "HH:MM": quem pede até `limite` recebe entre `de` e `ate`. */
export type Janela = { id: number; limite: string; de: string; ate: string };
export type Combinado = { de: Date; ate: Date };

const DIA = 86_400_000;
// shortcut: Brasília sem horário de verão; se ele voltar, o deslocamento passa a depender da data.
const em = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`);
const diaDe = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(d);
const horaDe = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }).format(d);
const semana = (d: Date) => new Date(`${diaDe(d)}T12:00:00Z`).getUTCDay();

type Regras = Pick<Loja, "janelas" | "dias_entrega">;

/** As próximas saídas em que ainda dá tempo de entrar, só nos dias com entrega. Vazio se não há saídas cadastradas. */
export function proximasEntregas({ janelas, dias_entrega }: Regras, agora = new Date(), quantas = 4): (Combinado & { limite: string })[] {
  const emOrdem = [...janelas].sort((a, b) => a.de.localeCompare(b.de));
  const lista = [];
  for (let i = 0; i <= 7 && lista.length < quantas; i++) {
    const quando = new Date(agora.getTime() + i * DIA);
    if (!dias_entrega.includes(semana(quando))) continue;
    for (const j of emOrdem) if (i > 0 || horaDe(agora) <= j.limite) lista.push({ de: em(diaDe(quando), j.de), ate: em(diaDe(quando), j.ate), limite: j.limite });
  }
  return lista.slice(0, quantas);
}
export const proximaEntrega = (regras: Regras, agora?: Date) => proximasEntregas(regras, agora, 1)[0] ?? null;

/** "hoje", "amanhã", "terça" ou "02/01". */
export function diaFalado(d: Date, agora = new Date()): string {
  const faltam = Math.round((em(diaDe(d), "12:00").getTime() - em(diaDe(agora), "12:00").getTime()) / DIA);
  if (faltam === 0) return "hoje";
  if (faltam === 1) return "amanhã";
  return faltam > 1 && faltam < 7
    ? new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, weekday: "long" }).format(d).replace("-feira", "")
    : new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit" }).format(d);
}

/** "hoje, entre 12h e 13h" */
export const quandoChega = (c: Combinado, agora = new Date()) => `${diaFalado(c.de, agora)}, entre ${curta(horaDe(c.de))} e ${curta(horaDe(c.ate))}`;

/** "03/01, entre 12h e 13h": no papel, "amanhã" fica errado no dia seguinte. */
export const dataDaEntrega = (c: Combinado) => quandoChega(c, new Date(0));

/** O horário combinado de um pedido; null nos que saem assim que ficam prontos. */
export const combinadoDe = (p: { entrega_de: Date | null; entrega_ate: Date | null }): Combinado | null => (p.entrega_de && p.entrega_ate ? { de: p.entrega_de, ate: p.entrega_ate } : null);
