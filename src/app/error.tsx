"use client";

export default function Erro({ reset }: { reset: () => void }) {
  return (
    <main style={{ padding: "4rem 1.25rem", maxWidth: "36rem", margin: "0 auto", display: "grid", gap: "1rem", justifyItems: "start" }}>
      <h1>A página não abriu</h1>
      <p>Houve uma falha do nosso lado. Nada do que você escolheu foi perdido.</p>
      <button className="botao" onClick={reset}>Tentar de novo</button>
    </main>
  );
}
