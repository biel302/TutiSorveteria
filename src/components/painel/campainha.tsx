"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BellRing } from "lucide-react";

function tocar(audio: AudioContext) {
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

  useEffect(() => {
    if (!ligada || !novos) return;
    tocar(audio.current!);
    const t = setInterval(() => tocar(audio.current!), 8000);
    return () => clearInterval(t);
  }, [ligada, novos]);

  useEffect(() => {
    document.title = novos ? `(${novos}) Pedido novo!` : "Pedidos";
  }, [novos]);

  if (ligada) return <p className="som-ligado"><BellRing aria-hidden /> Som ligado: toca quando chega pedido</p>;
  return (
    <button type="button" className="botao som" onClick={() => { audio.current = new AudioContext(); tocar(audio.current); setLigada(true); }}>
      <Bell aria-hidden /> Ligar o som de pedido novo
    </button>
  );
}
