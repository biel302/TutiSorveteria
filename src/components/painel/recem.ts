"use client";

import { useSyncExternalStore } from "react";
import type { Resposta } from "@/app/painel/acoes";

/** O que acabou de acontecer. `avisar` é o link do WhatsApp para contar ao cliente. */
export type Feito = { texto: string; desfazer?: () => Promise<Resposta | void>; avisar?: string; /** Cartão que mudou de lugar, para a tela mostrar onde ele foi parar. */ pedido?: { id: number; etapa: string }; /** O que dizer depois de "Desfazer". Sem isto, vale a resposta da ação. */ desfeito?: Omit<Feito, "desfazer" | "desfeito"> };
type Mostrado = Feito & { id: number; voltou?: boolean };

let feito: Mostrado | null = null;
let livreEm = 0;
let proximo = 1;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

/** Logo depois de uma ação a tela se move, e um segundo toque cairia no botão de outro pedido. */
export const toqueRepetido = () => Date.now() < livreEm;

export function anotar(d?: Feito & { voltou?: boolean }) {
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
/** Ao trocar de tela, um aviso com botão perde o sentido e só cobriria o conteúdo. */
export function trocouDeTela() {
  if (feito?.desfazer || feito?.avisar || feito?.pedido) esquecer();
}
/** Contorno que some sozinho, para o olho achar o que mudou. */
export const realcar = (e: Element) => e.animate([{ outline: "5px solid #1257c4", outlineOffset: "0" }, { outline: "5px solid #1257c4", outlineOffset: "0", offset: .8 }, { outline: "5px solid transparent", outlineOffset: "0" }], 3500);
export const useFeito = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; }, () => feito, () => null);
