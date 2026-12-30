import Link from "next/link";

export default function NaoEncontrada() {
  return (
    <main style={{ padding: "4rem 1.25rem", maxWidth: "36rem", margin: "0 auto", display: "grid", gap: "1rem", justifyItems: "start" }}>
      <h1>Não encontramos esta página</h1>
      <p>O endereço pode estar incompleto. Confira o link ou comece pelo cardápio.</p>
      <Link href="/" className="botao">Ir para o cardápio</Link>
    </main>
  );
}
