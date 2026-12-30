const formato = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 1950 -> "R$ 19,50" */
export const reais = (centavos: number) => formato.format(centavos / 100);

/** 1950 -> "19,50", para campos de formulário */
export const paraCampo = (centavos: number) => (centavos / 100).toFixed(2).replace(".", ",");

/** "19,50", "19.5", "R$ 1.234,50" -> centavos; null se não for um valor. */
export function lerReais(texto: string): number | null {
  let t = texto.replace(/[R$\s]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}
