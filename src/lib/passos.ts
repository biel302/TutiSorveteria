/** Passos da compra, na ordem. Sem banco: a tela e os testes usam. */
export const PASSOS = ["sacola", "entrega", "dados", "pagamento", "conferir"] as const;
export type Passo = (typeof PASSOS)[number];

/** O passo pedido no endereço da página, ou o primeiro que trava a compra antes dele. O pagamento não trava: dá para escolher em "conferir". */
export function passoPermitido(pedido: string | null, incompletos: readonly Passo[]): Passo {
  const i = Math.max(0, PASSOS.indexOf(pedido as Passo));
  const trava = PASSOS.slice(0, i).find((p) => p !== "pagamento" && incompletos.includes(p));
  return trava ?? PASSOS[i]!;
}

/** Pula o que já está preenchido: quem volta a comprar vai da sacola direto para conferir. */
export function proximoPasso(atual: Passo, incompletos: readonly Passo[], pagarNoFim: boolean): Passo {
  const falta = PASSOS.find((p) => p !== "pagamento" && incompletos.includes(p));
  if (falta) return falta;
  return incompletos.includes("pagamento") && atual !== "sacola" && !pagarNoFim ? "pagamento" : "conferir";
}
