"use client";

import { useState, useTransition } from "react";
import { tentar } from "../tentar";
import type { Resposta } from "@/app/painel/acoes";

/** Formulário que mostra a resposta da ação e não apaga o que a pessoa digitou se houver erro. */
export function Formulario({ acao, botao, children, className, limpar }: {
  acao: (f: FormData) => Promise<Resposta>; botao: string; children: React.ReactNode; className?: string; limpar?: boolean;
}) {
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [salvando, salvar] = useTransition();
  return (
    <form
      className={className ?? "formulario"}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const dados = new FormData(form);
        setResposta(null);
        salvar(async () => {
          const r = await tentar(() => acao(dados));
          setResposta(r);
          if (limpar && r?.certo) form.reset();
        });
      }}
    >
      {children}
      <button className="botao" disabled={salvando}>{salvando ? "Aguarde…" : botao}</button>
      <div role="status" className="resposta">
        {resposta && <p className={resposta.erro ? "aviso erro" : "aviso certo"}>{resposta.erro ?? resposta.certo}</p>}
      </div>
    </form>
  );
}
