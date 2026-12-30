"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** Recarrega os dados da página de tempos em tempos e avisa quando não há conexão. */
export function Atualizar({ segundos }: { segundos: number }) {
  const router = useRouter();
  const [semConexao, setSemConexao] = useState(false);
  useEffect(() => {
    let vivo = true;
    // router.refresh() sem conexão troca a página pela tela de erro do navegador: confira antes.
    const recarregar = async () => {
      const ok = await fetch("/api/vivo", { cache: "no-store", signal: AbortSignal.timeout(6000) }).then((r) => r.ok, () => false);
      if (!vivo) return;
      setSemConexao(!ok);
      if (ok) router.refresh();
    };
    const aoVoltar = () => { if (document.visibilityState === "visible") void recarregar(); };
    const t = setInterval(recarregar, segundos * 1000);
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("online", recarregar);
    return () => {
      vivo = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("online", recarregar);
    };
  }, [router, segundos]);
  return semConexao ? <p role="alert" className="aviso erro sem-conexao">Sem conexão. As novidades não estão chegando. Confira a internet; esta tela volta sozinha.</p> : null;
}
