"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { tentar } from "../tentar";
import type { Resposta } from "@/app/painel/acoes";
import { anotar, realcar, toqueRepetido, type Feito } from "./recem";

/** Botão que faz uma ação. Com `pergunta`, pede confirmação antes; o que vier em `feito` (ou na resposta da ação) aparece na faixa de aviso. */
export function Acao({ acao, children, className = "botao", pergunta, confirmar, feito, semEspera, calado, ...resto }: {
  acao: () => Promise<Resposta | void>; children: React.ReactNode; className?: string; pergunta?: string; confirmar?: string;
  feito?: Feito; /** O botão não muda de lugar: pode ser tocado logo depois de outro. */ semEspera?: boolean; /** O resultado já aparece ao lado do botão: a faixa só cobriria a tela. */ calado?: boolean; "aria-label"?: string; "aria-pressed"?: boolean; disabled?: boolean;
}) {
  const [fazendo, fazer] = useTransition();
  const [erro, setErro] = useState("");
  const botao = useRef<HTMLButtonElement>(null);
  const janela = useRef<HTMLDialogElement>(null);
  const agiu = useRef(false);
  // Linha que mudou de lugar: mostra onde ela foi parar e devolve o foco, que se perde quando o botão se move ou se desliga.
  useEffect(() => {
    if (fazendo || !agiu.current) return;
    agiu.current = false;
    const linha = botao.current?.closest("[data-realce]");
    if (!linha) return;
    linha.scrollIntoView({ block: "center" });
    realcar(linha);
    if (document.activeElement === document.body) (botao.current!.disabled ? linha.querySelector<HTMLElement>("button:not(:disabled)") : botao.current)?.focus({ preventScroll: true });
  }, [fazendo]);
  const executar = () => fazer(async () => {
    setErro("");
    janela.current?.close();
    const r = await tentar(acao);
    setErro(r?.erro ?? "");
    if (r?.erro) return;
    agiu.current = true;
    if (!calado && (feito || r?.certo)) anotar(feito ?? { texto: r!.certo! });
  });
  return (
    <>
      <button
        ref={botao} type="button" {...resto} className={className} aria-disabled={fazendo} aria-busy={fazendo} // sem "disabled" durante a ação: o foco do teclado se perderia
        onClick={() => { if (fazendo) return; if (!semEspera && toqueRepetido()) return; if (pergunta) janela.current?.showModal(); else executar(); }}
      >
        {children}
      </button>
      {erro && <p role="alert" className="aviso erro">{erro}</p>}
      {pergunta && (
        <dialog ref={janela} className="confirmar">
          <p>{pergunta}</p>
          <div>
            <button type="button" className="botao claro" onClick={() => janela.current?.close()}>Não, voltar</button>
            <button type="button" className="botao perigo" onClick={executar}>{confirmar}</button>
          </div>
        </dialog>
      )}
    </>
  );
}
