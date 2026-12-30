"use client";

import { useRef, useState, useTransition } from "react";
import { tentar } from "../tentar";
import type { Resposta } from "@/app/painel/acoes";
import { anotar, toqueRepetido, type Desfazer } from "./recem";

/** Botão que faz uma ação. Com `pergunta`, pede confirmação antes; com `desfazer`, deixa voltar atrás depois. */
export function Acao({ acao, children, className = "botao", pergunta, confirmar, desfazer, ...resto }: {
  acao: () => Promise<Resposta | void>; children: React.ReactNode; className?: string; pergunta?: string; confirmar?: string;
  desfazer?: Desfazer; "aria-label"?: string; "aria-pressed"?: boolean; disabled?: boolean;
}) {
  const [fazendo, fazer] = useTransition();
  const [erro, setErro] = useState("");
  const janela = useRef<HTMLDialogElement>(null);
  const executar = () => fazer(async () => {
    setErro("");
    janela.current?.close();
    const r = await tentar(acao);
    setErro(r?.erro ?? "");
    if (!r?.erro && (desfazer || pergunta)) anotar(desfazer);
  });
  return (
    <>
      <button
        type="button" {...resto} className={className} disabled={fazendo || resto.disabled} aria-busy={fazendo}
        onClick={() => { if (toqueRepetido()) return; if (pergunta) janela.current?.showModal(); else executar(); }}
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
