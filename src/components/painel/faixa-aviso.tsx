"use client";

import { useEffect, useState } from "react";
import { Check, MessageCircle, Undo2 } from "lucide-react";
import { tentar } from "../tentar";
import { usePathname } from "next/navigation";
import { anotar, esquecer, mostrar, trocouDeTela, useFeito, type Feito } from "./recem";

/** Diz o que acabou de mudar, em qualquer tela. Quando dá para voltar atrás, fica mais tempo e mostra "Desfazer". */
export function FaixaAviso() {
  const feito = useFeito();
  const [erro, setErro] = useState("");
  const id = feito?.id;
  const tempo = feito?.desfazer || feito?.avisar ? 20_000 : 5000;
  useEffect(() => {
    if (id === undefined) return;
    const t = setTimeout(() => esquecer(id), tempo);
    return () => clearTimeout(t);
  }, [id, tempo]);
  useEffect(() => {
    if (!erro) return;
    const t = setTimeout(() => setErro(""), 8000);
    return () => clearTimeout(t);
  }, [erro]);
  const caminho = usePathname();
  useEffect(() => trocouDeTela, [caminho]);
  const desfazer = feito?.desfazer;
  async function voltar() {
    const { desfeito } = feito!;
    esquecer();
    const r = await tentar(desfazer!);
    setErro(r?.erro ?? "");
    if (!r?.erro && (desfeito || r?.certo)) anotar({ ...(desfeito ?? { texto: r!.certo! }), voltou: true });
  }
  return (
    <div className="faixa-aviso" role="status">
      {feito && (
        <div key={feito.id}>
          <Check aria-hidden /> <b>{feito.texto}</b>
          {desfazer && <button type="button" onClick={voltar}><Undo2 aria-hidden /> Desfazer</button>}
          {feito.avisar && <a href={feito.avisar} target="_blank" rel="noopener" onClick={() => esquecer()}><MessageCircle aria-hidden /> Avisar cliente</a>}
        </div>
      )}
      {!feito && erro && <p className="aviso erro">{erro}</p>}
    </div>
  );
}

/** Para ações que terminam em outra página: a página nova mostra o aviso e limpa o endereço, para ele não voltar ao recarregar. */
export function AvisoAoAbrir({ texto, alvo }: Pick<Feito, "texto"> & { /** id do que mudou, para a tela ir até lá. */ alvo?: string }) {
  useEffect(() => {
    anotar({ texto });
    if (alvo) mostrar(() => document.getElementById(alvo));
    history.replaceState(null, "", location.pathname);
  }, [texto, alvo]);
  return null;
}
