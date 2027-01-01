"use client";

import { useRef } from "react";

/** Botão que abre uma janela com um formulário. O Formulario fecha a janela quando salva. */
export function Janela({ botao, titulo, children, perigo, className = "botao claro" }: { botao: React.ReactNode; titulo: string; children: React.ReactNode; /** Ação sem volta: fica por último, longe das outras. */ perigo?: React.ReactNode; className?: string }) {
  const janela = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => {
        janela.current?.showModal();
        janela.current?.querySelector<HTMLInputElement>("[data-foco]")?.select();
      }}>{botao}</button>
      <dialog ref={janela} className="confirmar" aria-label={titulo} onClose={(e) => { if (e.target === e.currentTarget) e.currentTarget.querySelectorAll("form").forEach((f) => f.reset()); }}>
        <h2>{titulo}</h2>
        {children}
        <button type="button" className="botao claro largo" onClick={() => janela.current?.close()}>Fechar sem mudar</button>
        {perigo && <div className="longe">{perigo}</div>}
      </dialog>
    </>
  );
}
