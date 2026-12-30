"use client";

import { useState } from "react";

type Fila = { id: string; titulo: string; quantos: number; conteudo: React.ReactNode };

/** No tablet, as filas ficam lado a lado. No celular, uma por vez, escolhida nas abas. */
export function Filas({ filas }: { filas: Fila[] }) {
  const [escolhida, setEscolhida] = useState<string | null>(null);
  // Sem escolha, mostra a primeira que tem pedido.
  const aberta = escolhida ?? (filas.find((f) => f.quantos) ?? filas[0]!).id;
  return (
    <>
      <div className="abas" role="group" aria-label="Etapa dos pedidos">
        {filas.map((f) => <button key={f.id} type="button" className={f.id} aria-pressed={f.id === aberta} onClick={() => setEscolhida(f.id)}><b>{f.quantos}</b> {f.titulo}</button>)}
      </div>
      <div className="filas">
        {filas.map((f) => (
          <section key={f.id} className={f.id === aberta ? `fila ${f.id} aberta` : `fila ${f.id}`} aria-labelledby={`fila-${f.id}`}>
            <h2 id={`fila-${f.id}`}>{f.titulo} <span>{f.quantos}</span></h2>
            {f.conteudo}
          </section>
        ))}
      </div>
    </>
  );
}
