const formato = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 1950 -> "R$ 19,50" */
export const reais = (centavos: number) => formato.format(centavos / 100);

/** 1950 -> "19,50", para campos de formulário */
export const paraCampo = (centavos: number) => (centavos / 100).toFixed(2).replace(".", ",");

/** Preço que parece erro de digitação (370 em vez de 37): metade a mais ou um terço a menos do que era, ou muito alto em produto novo. */
export const precoEstranho = (novo: number, antes?: number) => antes ? novo * 2 >= antes * 3 || novo * 3 <= antes * 2 : novo >= 200_00;

/** "1.200" -> 1200: quantidade inteira, com ou sem ponto de milhar. */
export const lerInteiro = (texto: string): number | null => (/^(\d+|\d{1,3}(\.\d{3})+)$/.test(texto.trim()) ? Number(texto.replace(/\./g, "")) : null);

/** "19,50", "19.5", "R$ 1.234,50" -> centavos; null se não for um valor. */
export function lerReais(texto: string): number | null {
  let t = texto.replace(/[R$\s]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}
