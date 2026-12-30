"use client";

export default function Erro({ reset }: { reset: () => void }) {
  return (
    <main className="recado-inteiro">
      <img src="/logo.png" alt="Tutti Gelato" width={120} height={120} />
      <h1>A página não abriu</h1>
      <p>Pode ser a internet ou uma falha nossa. Tente de novo em alguns instantes.</p>
      <button className="botao grande" onClick={reset}>Tentar de novo</button>
    </main>
  );
}
