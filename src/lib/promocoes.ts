import type { Linha } from "./linhas.ts";

/** O que o dono ligou em Loja > Promoções. Null ou vazio = desligado. Dinheiro em centavos. */
export type Promocoes = { frete_gratis: number | null; picoles_minimo: number | null; picoles_desconto: number | null; brinde: string; brinde_pedidos: number };

type Item = { linha: Linha; preco: number; quantidade: number };

/** A conta do pedido. O navegador usa para mostrar; quem vale é o servidor, com a mesma função. */
export function fazerConta(itens: Item[], taxa: number, promo: Promocoes) {
  const soma = (l: Item[]) => l.reduce((s, i) => s + i.preco * i.quantidade, 0);
  const picoles = itens.filter((i) => i.linha === "picole");
  const quantos = picoles.reduce((s, i) => s + i.quantidade, 0);
  const desconto = promo.picoles_minimo && promo.picoles_desconto && quantos >= promo.picoles_minimo ? Math.round((soma(picoles) * promo.picoles_desconto) / 100) : 0;
  const bruto = soma(itens);
  const subtotal = bruto - desconto;
  const freteGratis = promo.frete_gratis !== null && subtotal >= promo.frete_gratis;
  return {
    bruto, desconto, subtotal, taxa: freteGratis ? 0 : taxa, freteGratis,
    faltaFrete: promo.frete_gratis !== null && !freteGratis ? promo.frete_gratis - subtotal : 0,
    faltamPicoles: promo.picoles_minimo && quantos > 0 && !desconto ? promo.picoles_minimo - quantos : 0,
  };
}
