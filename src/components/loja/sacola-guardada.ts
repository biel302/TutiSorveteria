"use client";

import { useSyncExternalStore } from "react";
import type { FormaPagamento } from "@/lib/pedido-tipos";
import { MAXIMO_POR_ITEM, type ItemSacola } from "@/lib/sacola-tipos";

const CHAVE = "tutti-sacola-2";
const CHAVE_PEDIDO = "tutti-ultimo-pedido";
const CHAVE_DADOS = "tutti-dados";
const CHAVE_RASCUNHO = "tutti-rascunho";
const VAZIA: ItemSacola[] = [];
let texto: string | null = null;
let itens: ItemSacola[] = VAZIA;
const ouvintes = new Set<() => void>();

function ler(): ItemSacola[] {
  const atual = guardado(CHAVE);
  if (atual !== texto) {
    texto = atual;
    try { itens = atual ? (JSON.parse(atual) as ItemSacola[]) : VAZIA; } catch { itens = VAZIA; }
  }
  return itens;
}
function guardado(chave: string) {
  try { return localStorage.getItem(chave); } catch { return null; }
}
function gravar(novos: ItemSacola[]) {
  localStorage.setItem(CHAVE, JSON.stringify(novos));
  ouvintes.forEach((f) => f());
}
function assinar(f: () => void) {
  ouvintes.add(f);
  window.addEventListener("storage", f);
  return () => { ouvintes.delete(f); window.removeEventListener("storage", f); };
}

/** Para não digitar tudo de novo no próximo pedido. Fica só neste aparelho. */
export type DadosCliente = { nome: string; telefone: string; tipo: "retirada" | "entrega"; cidadeId: number | null; endereco: string; bairro: string; complemento: string };
export function lerDados(): Partial<DadosCliente> {
  try { return (JSON.parse(guardado(CHAVE_DADOS) ?? "{}") ?? {}) as Partial<DadosCliente>; } catch { return {}; }
}

/** O que já foi preenchido na sacola, para não se perder quando a pessoa volta ao cardápio. Some ao fechar o site. */
export type Rascunho = Partial<Omit<DadosCliente, "tipo"> & { tipo: DadosCliente["tipo"] | null; pagamento: FormaPagamento | null; troco: string; observacao: string; /** Começo da entrega escolhida. */ saida: string }>;
export function lerRascunho(): Rascunho {
  try { return (JSON.parse(sessionStorage.getItem(CHAVE_RASCUNHO) ?? "{}") ?? {}) as Rascunho; } catch { return {}; }
}
export function guardarRascunho(r: Rascunho) {
  try { sessionStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(r)); } catch { /* sem espaço ou bloqueado: só perde o rascunho */ }
}

export const useSacola = () => useSyncExternalStore(assinar, ler, () => VAZIA);
export const useUltimoPedido = () => useSyncExternalStore(assinar, () => guardado(CHAVE_PEDIDO), () => null);

export const sacola = {
  adicionar(novo: ItemSacola) {
    const igual = ler().find((i) => i.produtoId === novo.produtoId);
    gravar(igual
      ? ler().map((i) => (i === igual ? { ...i, quantidade: Math.min(MAXIMO_POR_ITEM, i.quantidade + novo.quantidade) } : i))
      : [...ler(), novo]);
  },
  mudar(indice: number, quantidade: number) {
    gravar(quantidade < 1 ? ler().filter((_, i) => i !== indice) : ler().map((x, i) => (i === indice ? { ...x, quantidade: Math.min(MAXIMO_POR_ITEM, quantidade) } : x)));
  },
  /** Devolve ao mesmo lugar um item que foi retirado. */
  repor(indice: number, item: ItemSacola) {
    const antes = ler();
    gravar([...antes.slice(0, indice), item, ...antes.slice(indice)]);
  },
  /** "Pedir de novo": os mesmos produtos do outro pedido, no lugar do que havia. */
  trocar: (novos: ItemSacola[]) => gravar(novos),
  esquecerDados() {
    for (const c of [CHAVE_DADOS, CHAVE_PEDIDO]) try { localStorage.removeItem(c); } catch { /* bloqueado: nada guardado */ }
    try { sessionStorage.removeItem(CHAVE_RASCUNHO); } catch { /* nada guardado */ }
    ouvintes.forEach((f) => f());
  },
  concluir(token: string, dados: DadosCliente) {
    localStorage.setItem(CHAVE_DADOS, JSON.stringify(dados));
    localStorage.setItem(CHAVE_PEDIDO, token);
    try { sessionStorage.removeItem(CHAVE_RASCUNHO); } catch { /* nada guardado */ }
    gravar([]);
  },
};
