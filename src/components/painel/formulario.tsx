"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { tentar } from "../tentar";
import type { Resposta } from "@/app/painel/acoes";
import { anotar } from "./recem";

/** Formulário que avisa quando salvou e não apaga o que a pessoa digitou se houver erro. Avisa antes de sair sem salvar. */
export function Formulario({ acao, botao, children, className, limpar }: {
  acao: (f: FormData) => Promise<Resposta>; botao: string; children: React.ReactNode; className?: string; limpar?: boolean;
}) {
  const router = useRouter();
  const [erro, setErro] = useState<{ texto: string; campo?: HTMLElement | null }>();
  const [salvando, salvar] = useTransition();
  const [mudou, setMudou] = useState(false);
  const [destino, setDestino] = useState("");
  /** "Salvar e sair": para onde ir se der certo. */
  const sairPara = useRef("");
  const janela = useRef<HTMLDialogElement>(null);
  const [pergunta, setPergunta] = useState("");
  const confirmacao = useRef<HTMLDialogElement>(null);
  const confirmado = useRef(false);

  const limparErro = () => { erro?.campo?.removeAttribute("aria-invalid"); setErro(undefined); };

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
      noValidate // o servidor confere tudo e responde em português; o balão do navegador é pequeno e some
      className={className ?? "formulario"}
      onChange={() => { setMudou(true); limparErro(); }}
      onReset={() => setMudou(false)}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const dados = new FormData(form);
        if (confirmado.current) dados.set("confirmado", "1");
        confirmado.current = false;
        limparErro();
        salvar(async () => {
          const r = await tentar(() => acao(dados));
          if (r?.confirme) {
            setPergunta(r.confirme);
            return confirmacao.current?.showModal();
          }
          const seguir = sairPara.current;
          sairPara.current = "";
          if (r?.erro) {
            const campo = r.campo ? form.querySelector<HTMLElement>(`.campo [name="${r.campo}"]`) : null;
            campo?.setAttribute("aria-invalid", "true");
            campo?.focus({ preventScroll: true });
            campo?.scrollIntoView({ block: "center" });
            return setErro({ texto: r.erro, campo });
          }
          if (r?.certo) anotar({ texto: r.certo, desfazer: r.desfazer });
          setMudou(false);
          if (limpar) form.reset();
          form.closest("dialog")?.close();
          if (seguir) router.push(seguir);
        });
      }}
    >
      {children}
      {erro?.campo && createPortal(<small className="falta-campo" role="alert">{erro.texto}</small>, erro.campo.closest(".campo")!)}
      <div className="salvar">
        <div role="alert" className="resposta">{erro && !erro.campo && <p className="aviso erro">{erro.texto}</p>}</div>
        <button className="botao" disabled={salvando}>{salvando ? "Aguarde…" : botao}</button>
      </div>
      <dialog ref={confirmacao} className="confirmar" onCancel={() => { sairPara.current = ""; }}>
        <p>{pergunta}</p>
        <div>
          <button type="button" className="botao claro" onClick={() => { sairPara.current = ""; confirmacao.current?.close(); }}>Não, vou corrigir</button>
          <button type="button" className="botao" onClick={(e) => { confirmado.current = true; confirmacao.current?.close(); e.currentTarget.form!.requestSubmit(); }}>Sim, está certo</button>
        </div>
      </dialog>
      <dialog ref={janela} className="confirmar">
        <p>Você mudou alguma coisa e ainda não salvou. O que você quer fazer?</p>
        <div>
          <button type="button" className="botao" onClick={(e) => { sairPara.current = destino; janela.current?.close(); e.currentTarget.form!.requestSubmit(); }}>Salvar e sair</button>
          <button type="button" className="botao claro" onClick={() => { setMudou(false); janela.current?.close(); router.push(destino); }}>Sair sem salvar</button>
          <button type="button" className="botao claro" onClick={() => janela.current?.close()}>Continuar aqui</button>
        </div>
      </dialog>
    </form>
  );
}
