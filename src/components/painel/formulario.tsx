"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { tentar } from "../tentar";
import type { Resposta } from "@/app/painel/acoes";

/** Formulário que mostra a resposta da ação e não apaga o que a pessoa digitou se houver erro. Avisa antes de sair sem salvar. */
export function Formulario({ acao, botao, children, className, limpar }: {
  acao: (f: FormData) => Promise<Resposta>; botao: string; children: React.ReactNode; className?: string; limpar?: boolean;
}) {
  const router = useRouter();
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [salvando, salvar] = useTransition();
  const [mudou, setMudou] = useState(false);
  const [destino, setDestino] = useState("");
  const janela = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!mudou) return;
    const aoFechar = (e: BeforeUnloadEvent) => e.preventDefault();
    const aoTocar = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target || link.origin !== location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      setDestino(link.pathname + link.search);
      janela.current?.showModal();
    };
    window.addEventListener("beforeunload", aoFechar);
    document.addEventListener("click", aoTocar, true);
    return () => { window.removeEventListener("beforeunload", aoFechar); document.removeEventListener("click", aoTocar, true); };
  }, [mudou]);

  return (
    <form
      className={className ?? "formulario"}
      onChange={() => { setMudou(true); setResposta(null); }}
      onReset={() => setMudou(false)}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const dados = new FormData(form);
        setResposta(null);
        salvar(async () => {
          const r = await tentar(() => acao(dados));
          setResposta(r);
          if (r?.erro) return;
          setMudou(false);
          if (limpar) form.reset();
          form.closest("dialog")?.close();
        });
      }}
    >
      {children}
      <div className="salvar">
        <button className="botao" disabled={salvando}>{salvando ? "Aguarde…" : botao}</button>
        <div role="status" className="resposta">
          {resposta && <p className={resposta.erro ? "aviso erro" : "aviso certo"}>{resposta.erro ?? resposta.certo}</p>}
        </div>
      </div>
      <dialog ref={janela} className="confirmar">
        <p>Você mudou alguma coisa e ainda não salvou. Quer sair mesmo assim?</p>
        <div>
          <button type="button" className="botao claro" onClick={() => janela.current?.close()}>Não, quero salvar</button>
          <button type="button" className="botao perigo" onClick={() => { setMudou(false); janela.current?.close(); router.push(destino); }}>Sair sem salvar</button>
        </div>
      </dialog>
    </form>
  );
}
