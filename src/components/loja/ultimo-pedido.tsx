"use client";

import Link from "next/link";
import { useUltimoPedido } from "./sacola-guardada";

/** Logo no alto: quem acabou de pedir volta ao site para saber do pedido. */
export function UltimoPedido() {
  const token = useUltimoPedido();
  return token && <Link href={`/pedido/${token}`} className="ultimo-pedido">Ver como está o meu último pedido</Link>;
}
