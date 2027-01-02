"use client";

import { useState } from "react";

// Sobrevive à troca de tela do painel: quem foi ver o estoque não perde o que já separou.
const separados = new Map<number, ReadonlySet<number>>();

/** Um pedido, uma sacola: marca cada item ao colocar. O botão de pronto só aparece com tudo marcado. */
export function Conferencia({ pedido, itens, children }: { pedido: number; itens: { nome: string; quantidade: number }[]; children: React.ReactNode }) {
  const [marcados, setMarcados] = useState<ReadonlySet<number>>(() => separados.get(pedido) ?? new Set());
  const faltam = itens.length - marcados.size;
  const marcar = (i: number) => {
    const novo = new Set(marcados);
    if (!novo.delete(i)) novo.add(i);
    separados.set(pedido, novo);
    setMarcados(novo);
  };
  return (
    <div className="conferencia">
      <p>Marque cada item ao colocar na sacola do pedido {pedido}.</p>
      <ul>
        {itens.map((i, k) => (
          <li key={k}><label><input type="checkbox" checked={marcados.has(k)} onChange={() => marcar(k)} /><span><b>{i.quantidade}x</b> {i.nome}</span></label></li>
        ))}
      </ul>
      {faltam > 0 ? <p className="faltam" role="status">{faltam === 1 ? "Falta marcar 1 item" : `Falta marcar ${faltam} itens`}</p> : children}
    </div>
  );
}
