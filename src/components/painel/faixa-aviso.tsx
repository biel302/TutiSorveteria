"use client";

import { useEffect, useState } from "react";
import { Check, MessageCircle, Undo2 } from "lucide-react";
import { tentar } from "../tentar";
import { anotar, esquecer, useFeito, type Feito } from "./recem";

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
  const desfazer = feito?.desfazer;
  return (
    <div className="faixa-aviso" role="status">
      {feito && (
        <div key={feito.id}>
          <Check aria-hidden /> <b>{feito.texto}</b>
          {desfazer && <button type="button" onClick={async () => { esquecer(); setErro((await tentar(desfazer))?.erro ?? ""); }}><Undo2 aria-hidden /> Desfazer</button>}
          {feito.avisar && <a href={feito.avisar} target="_blank" rel="noopener" onClick={() => esquecer()}><MessageCircle aria-hidden /> Avisar cliente</a>}
        </div>
      )}
      {!feito && erro && <p className="aviso erro">{erro}</p>}
    </div>
  );
}

/** Para ações que terminam em outra página: a página nova mostra o aviso e limpa o endereço, para ele não voltar ao recarregar. */
export function AvisoAoAbrir({ texto }: Pick<Feito, "texto">) {
  useEffect(() => {
    anotar({ texto });
    history.replaceState(null, "", location.pathname);
  }, [texto]);
  return null;
}
