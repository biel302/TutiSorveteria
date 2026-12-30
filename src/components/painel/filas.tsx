"use client";

import { useEffect, useRef, useState } from "react";
import { useFeito } from "./recem";

type Fila = { id: string; titulo: string; quantos: number; conteudo: React.ReactNode };

/** No tablet, as filas ficam lado a lado. No celular, uma por vez, escolhida nas abas. */
export function Filas({ filas }: { filas: Fila[] }) {
  const [escolhida, setEscolhida] = useState<string | null>(null);
  // Sem escolha, mostra a primeira que tem pedido.
  const aberta = escolhida ?? (filas.find((f) => f.quantos) ?? filas[0]!).id;
  const feito = useFeito();
  const mostrado = useRef(0);
  useEffect(() => {
    if (!feito?.pedido || mostrado.current === feito.id) return;
    // O aviso chega antes da lista nova: espera o cartão aparecer na etapa certa.
    const cartao = document.querySelector<HTMLElement>(`#pedido-${feito.pedido.id}[data-etapa="${feito.pedido.etapa}"]`);
    if (!cartao?.offsetParent) return;
    mostrado.current = feito.id;
    cartao.animate([{ outline: "5px solid #1257c4", outlineOffset: "0" }, { outline: "5px solid #1257c4", outlineOffset: "0", offset: .8 }, { outline: "5px solid transparent", outlineOffset: "0" }], 3500);
    if (matchMedia("(max-width: 47.99rem)").matches) cartao.scrollIntoView({ block: "start" });
  }, [feito, filas]);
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
