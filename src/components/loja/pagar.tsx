"use client";

import { useState, useTransition } from "react";
import { tentar } from "../tentar";
import { pagarAgora } from "@/app/(loja)/acoes";

export function Pagar({ token }: { token: string }) {
  const [erro, setErro] = useState("");
  const [abrindo, abrir] = useTransition();
  return (
    <>
      <button className="botao largo" disabled={abrindo} onClick={() => abrir(async () => setErro((await tentar(() => pagarAgora(token)))?.erro ?? ""))}>
        {abrindo ? "Abrindo pagamento…" : "Pagar agora"}
      </button>
      <div role="alert">{erro && <p className="aviso erro">{erro}</p>}</div>
    </>
  );
}
