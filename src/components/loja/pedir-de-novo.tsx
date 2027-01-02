"use client";

import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import type { ItemSacola } from "@/lib/sacola-tipos";
import { sacola } from "./sacola-guardada";

/** Põe na sacola os mesmos produtos. Se algum acabou ou saiu do cardápio, a sacola avisa. */
export function PedirDeNovo({ itens }: { itens: ItemSacola[] }) {
  const router = useRouter();
  return (
    <button type="button" className="botao grande largo" onClick={() => { sacola.trocar(itens); router.push("/sacola"); }}><RotateCcw aria-hidden /> Pedir de novo</button>
  );
}
