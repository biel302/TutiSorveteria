"use client";

import { useRef, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { AVISO } from "./guardar-convite";

type Convite = Event & { prompt: () => Promise<unknown> };
declare global { interface Window { conviteInstalar?: Convite | null } }

function modo(): "instalado" | "convite" | "iphone" | "android" | "nenhum" {
  if (matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "instalado";
  if (window.conviteInstalar) return "convite";
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1)) return "iphone";
  return /Android/.test(navigator.userAgent) && window.conviteInstalar !== null ? "android" : "nenhum";
}
const ouvir = (f: () => void) => { window.addEventListener(AVISO, f); return () => window.removeEventListener(AVISO, f); };

/** Convite para pôr o site na tela do celular. Some quando já está instalado ou o navegador não permite. */
export function Instalar({ titulo, texto, className }: { titulo: string; texto: string; className?: string }) {
  const aqui = useSyncExternalStore(ouvir, modo, () => "nenhum" as const);
  const janela = useRef<HTMLDialogElement>(null);
  if (aqui === "nenhum" || aqui === "instalado") return null;
  const tocar = async () => {
    if (aqui !== "convite") return janela.current?.showModal();
    await window.conviteInstalar!.prompt();
  };
  return (
    <section className={className ?? "instalar"}>
      <img src="/icone-192.png" alt="" width={72} height={72} />
      <div><h2>{titulo}</h2><p>{texto}</p></div>
      <button type="button" className="botao" onClick={tocar}><Download aria-hidden /> Instalar aplicativo</button>
      <dialog ref={janela} className="confirmar" aria-label="Como instalar o aplicativo">
        <h2>Como instalar</h2>
        {aqui === "iphone" ? (
          <ol className="passo-a-passo">
            <li>Abra esta página no <b>Safari</b>.</li>
            <li>Toque no botão <b>Compartilhar</b>, o quadrado com uma seta para cima.</li>
            <li>Desça a lista e toque em <b>Adicionar à Tela de Início</b>.</li>
            <li>Toque em <b>Adicionar</b>. O ícone aparece junto dos outros aplicativos.</li>
          </ol>
        ) : (
          <ol className="passo-a-passo">
            <li>Abra esta página no <b>Chrome</b>.</li>
            <li>Toque nos <b>três pontinhos</b>, no canto de cima.</li>
            <li>Toque em <b>Adicionar à tela inicial</b> ou <b>Instalar aplicativo</b>.</li>
            <li>Confirme em <b>Instalar</b>. O ícone aparece junto dos outros aplicativos.</li>
          </ol>
        )}
        <div><button type="button" className="botao" onClick={() => janela.current?.close()}>Entendi</button></div>
      </dialog>
    </section>
  );
}
