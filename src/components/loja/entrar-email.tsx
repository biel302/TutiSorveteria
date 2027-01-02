"use client";

import { useState, useTransition } from "react";
import { entrarComCodigo, pedirCodigo } from "@/app/(loja)/entrar/acoes";
import { tentar } from "../tentar";

/** Sem senha para lembrar: escreve o e-mail, recebe 6 números e entra. */
export function EntrarEmail({ para }: { para: string }) {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState("");
  const [indo, ir] = useTransition();
  const fazer = (acao: () => Promise<{ erro?: string }>, certo?: () => void) => ir(async () => {
    setErro("");
    const r = await tentar(acao);
    if (r?.erro) setErro(r.erro); else certo?.();
  });
  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault();
      const codigo = String(new FormData(e.currentTarget).get("codigo") ?? "");
      if (enviado) fazer(() => entrarComCodigo(email, codigo, para)); else fazer(() => pedirCodigo(email), () => setEnviado(true));
    }}>
      {enviado ? (<>
        <p role="status">Enviamos um código de 6 números para <b>{email.trim()}</b>. Se não achar, olhe no lixo eletrônico.</p>
        <label className="campo"><span>Código de 6 números</span><input key="codigo" name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus /></label>
      </>) : <label className="campo"><span>Seu e-mail</span><input key="email" name="email" type="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} /></label>}
      {erro && <p role="alert" className="aviso erro">{erro}</p>}
      <button className="botao grande largo" disabled={indo}>{indo ? "Aguarde…" : enviado ? "Entrar" : "Receber o código"}</button>
      {enviado && <button type="button" className="botao claro largo" disabled={indo} onClick={() => { setEnviado(false); setErro(""); }}>Trocar o e-mail ou pedir outro código</button>}
    </form>
  );
}
