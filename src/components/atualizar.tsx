"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Recarrega os dados da página de tempos em tempos e quando a pessoa volta para ela. */
export function Atualizar({ segundos }: { segundos: number }) {
  const router = useRouter();
  useEffect(() => {
    const recarregar = () => { if (document.visibilityState === "visible") router.refresh(); };
    const t = setInterval(() => router.refresh(), segundos * 1000);
    document.addEventListener("visibilitychange", recarregar);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", recarregar); };
  }, [router, segundos]);
  return null;
}
