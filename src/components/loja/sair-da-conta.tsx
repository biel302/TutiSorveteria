"use client";

import { useRef, useTransition } from "react";
import { apagarConta, sairDaConta } from "@/app/(loja)/entrar/acoes";
import { sacola } from "./sacola-guardada";

export function SairDaConta() {
  const janela = useRef<HTMLDialogElement>(null);
  const [indo, ir] = useTransition();
  // O endereço também fica guardado no aparelho: quem sai da conta espera que ele suma daqui.
  const sair = (acao: () => Promise<void>) => ir(async () => { sacola.esquecerDados(); await acao(); });
  return (
    <div className="sair">
      <button type="button" className="botao claro largo" disabled={indo} onClick={() => sair(sairDaConta)}>Sair da conta</button>
      <button type="button" className="botao claro largo" disabled={indo} onClick={() => janela.current?.showModal()}>Apagar minha conta</button>
      <dialog ref={janela} className="janela" aria-labelledby="t-apagar">
        <div>
          <h2 id="t-apagar">Apagar sua conta?</h2>
          <p>Seu e-mail e seu endereço guardado são apagados, e não dá para voltar atrás. Os pedidos já feitos continuam registrados na loja.</p>
          <button type="button" className="botao largo" onClick={() => janela.current?.close()}>Não, voltar</button>
          <button type="button" className="botao claro largo" disabled={indo} onClick={() => sair(apagarConta)}>Sim, apagar</button>
        </div>
      </dialog>
    </div>
  );
}
