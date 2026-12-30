"use client";

import { useSyncExternalStore } from "react";
import type { Resposta } from "@/app/painel/acoes";

/** O que acabou de acontecer. `avisar` é o link do WhatsApp para contar ao cliente. */
export type Feito = { texto: string; desfazer?: () => Promise<Resposta | void>; avisar?: string; /** Cartão que mudou de lugar, para a tela mostrar onde ele foi parar. */ pedido?: { id: number; etapa: string } };
type Mostrado = Feito & { id: number };

let feito: Mostrado | null = null;
let livreEm = 0;
let proximo = 1;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

/** Logo depois de uma ação a tela se move, e um segundo toque cairia no botão de outro pedido. */
export const toqueRepetido = () => Date.now() < livreEm;

export function anotar(d?: Feito) {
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
