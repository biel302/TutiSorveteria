import Link from "next/link";

export default function NaoEncontrada() {
  return (
    <main className="recado-inteiro">
      <img src="/logo.png" alt="Tutti Gelato" width={120} height={120} />
      <h1>Não encontramos esta página</h1>
      <p>O endereço pode estar incompleto. Confira o link ou comece pelo cardápio.</p>
      <Link href="/" className="botao grande">Ir para o cardápio</Link>
    </main>
  );
}
