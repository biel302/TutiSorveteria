"use client";

import { useEffect, useRef, useState } from "react";
import { realcar, useFeito } from "./recem";

type Fila = { id: string; titulo: string; quantos: number; conteudo: React.ReactNode };

/** No tablet, as filas ficam lado a lado. No celular, uma por vez, escolhida nas abas. */
export function Filas({ filas }: { filas: Fila[] }) {
  const [escolhida, setEscolhida] = useState<string | null>(null);
  // Sem escolha, mostra a primeira que tem pedido.
  const aberta = escolhida ?? (filas.find((f) => f.quantos) ?? filas[0]!).id;
  const quadro = useRef<HTMLDivElement>(null);
  // "Mais opções" aberto no pé da coluna ficaria escondido: rola até ele.
  useEffect(() => {
    const aoAbrir = (e: Event) => { if ((e.target as HTMLDetailsElement).open) (e.target as Element).lastElementChild!.scrollIntoView({ block: "nearest" }); };
    const q = quadro.current!;
    q.addEventListener("toggle", aoAbrir, true);
    return () => q.removeEventListener("toggle", aoAbrir, true);
  }, []);
  const feito = useFeito();
  const mostrado = useRef(0);
  useEffect(() => {
    if (!feito?.pedido || mostrado.current === feito.id) return;
    // O aviso chega antes da lista nova: espera o cartão aparecer na etapa certa.
    const cartao = document.querySelector<HTMLElement>(`#pedido-${feito.pedido.id}[data-etapa="${feito.pedido.etapa}"]`);
    if (!cartao?.offsetParent) return;
    mostrado.current = feito.id;
    realcar(cartao);
    // No celular o cartão vai para o alto da tela; no tablet, só a coluna dele rola, e o resto fica onde estava.
    cartao.scrollIntoView({ block: matchMedia("(max-width: 47.99rem)").matches ? "start" : "nearest" });
  }, [feito, filas]);
  return (
    <>
      <div className="abas" role="group" aria-label="Etapa dos pedidos">
        {filas.map((f) => <button key={f.id} type="button" className={f.id} aria-pressed={f.id === aberta} onClick={() => setEscolhida(f.id)}><b>{f.quantos}</b> {f.titulo}</button>)}
      </div>
      <div className="filas" ref={quadro}>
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
