"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, BellRing } from "lucide-react";

async function tocar(audio: AudioContext) {
  await audio.resume(); // o tablet suspende o som quando a tela apaga
  [660, 880, 660, 880].forEach((nota, i) => {
    const t = audio.currentTime + i * 0.28;
    const som = audio.createOscillator();
    const volume = audio.createGain();
    som.frequency.value = nota;
    volume.gain.setValueAtTime(0.5, t);
    volume.gain.exponentialRampToValueAtTime(0.01, t + 0.26);
    som.connect(volume).connect(audio.destination);
    som.start(t);
    som.stop(t + 0.27);
  });
}

/** Toca a cada 8 segundos enquanto houver pedido novo. O navegador só libera som depois de um toque. */
export function Campainha({ novos }: { novos: number }) {
  const audio = useRef<AudioContext | null>(null);
  const [ligada, setLigada] = useState(false);
  const aqui = usePathname();

  useEffect(() => {
    if (!ligada || !novos) return;
    void tocar(audio.current!);
    const t = setInterval(() => void tocar(audio.current!), 8000);
    return () => clearInterval(t);
  }, [ligada, novos]);

  useEffect(() => {
    document.title = (novos ? `(${novos}) ` : "") + document.title.replace(/^\(\d+\) /, "");
  }, [novos, aqui]);

  if (ligada) return <p className="som-ligado"><BellRing aria-hidden /> Som ligado</p>;
  const ligar = () => { audio.current = new AudioContext(); void tocar(audio.current); setLigada(true); };
  // Com pedido esperando, o botão comum passa despercebido: vira uma faixa inteira.
  return novos > 0
    ? <button type="button" className="som-desligado" onClick={ligar}><Bell aria-hidden /> <span>O som está desligado. <b>Toque para ouvir os pedidos</b></span></button>
    : <button type="button" className="botao som" onClick={ligar}><Bell aria-hidden /> Ligar o som</button>;
}
