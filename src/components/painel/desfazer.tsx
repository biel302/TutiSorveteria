"use client";

import { useEffect, useState } from "react";
import { Check, Undo2 } from "lucide-react";
import { tentar } from "../tentar";
import { esquecer, useFeito } from "./recem";

/** Diz o que acabou de mudar e deixa voltar atrás por 10 segundos. */
export function Desfazer() {
  const feito = useFeito();
  const [erro, setErro] = useState("");
  const id = feito?.id;
  useEffect(() => {
    if (id === undefined) return;
    const t = setTimeout(() => esquecer(id), 10_000);
    return () => clearTimeout(t);
  }, [id]);
  useEffect(() => {
    if (!erro) return;
    const t = setTimeout(() => setErro(""), 8000);
    return () => clearTimeout(t);
  }, [erro]);
  return (
    <div className="desfazer" role="status">
      {feito && (
        <div key={feito.id}>
          <Check aria-hidden /> <b>{feito.texto}</b>
          <button type="button" onClick={async () => { esquecer(); setErro((await tentar(feito.acao))?.erro ?? ""); }}><Undo2 aria-hidden /> Desfazer</button>
        </div>
      )}
      {!feito && erro && <p className="aviso erro">{erro}</p>}
    </div>
  );
}
