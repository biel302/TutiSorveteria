"use client";

import { useSyncExternalStore } from "react";
import type { Resposta } from "@/app/painel/acoes";

export type Desfazer = { texto: string; acao: () => Promise<Resposta | void> };
type Feito = Desfazer & { id: number };

let feito: Feito | null = null;
let livreEm = 0;
let proximo = 1;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

/** Logo depois de uma ação a tela se move, e um segundo toque cairia no botão de outro pedido. */
export const toqueRepetido = () => Date.now() < livreEm;

export function anotar(d: Desfazer | undefined) {
  livreEm = Date.now() + 800;
  if (!d) return;
  feito = { ...d, id: proximo++ };
  avisar();
}
export function esquecer(id?: number) {
  if (id !== undefined && feito?.id !== id) return;
  feito = null;
  avisar();
}
export const useFeito = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; }, () => feito, () => null);
