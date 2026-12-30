import { FUSO } from "./loja.ts";

const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });

/** "40 a 60 minutos" -> "entre 18:40 e 19:00". Null se a loja escreveu de outro jeito ou se a hora já passou. */
export function previsao(prazo: string, desde: Date, agora = new Date()): string | null {
  const m = prazo.match(/^(\d{1,3})(?:\s*(?:a|até|-)\s*(\d{1,3}))?\s*min(?:utos?)?\.?$/i);
  if (!m) return null;
  const em = (minutos: string) => new Date(desde.getTime() + Number(minutos) * 60_000);
  const fim = em(m[2] ?? m[1]!);
  if (fim < agora) return null;
  return m[2] ? `entre ${hora.format(em(m[1]!))} e ${hora.format(fim)}` : `por volta das ${hora.format(fim)}`;
}
