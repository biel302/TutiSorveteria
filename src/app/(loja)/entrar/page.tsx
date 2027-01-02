import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EntrarEmail } from "@/components/loja/entrar-email";
import { Topo } from "@/components/loja/topo";
import { loginEmailAtivo } from "@/lib/email";
import { loginGoogleAtivo } from "@/lib/google";
import { lerLoja } from "@/lib/loja";
import { lerCliente } from "@/lib/sessao-cliente";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ para?: string; falhou?: string }> }) {
  const email = loginEmailAtivo(), google = loginGoogleAtivo();
  if (!email && !google) notFound();
  const [q, loja, cliente] = await Promise.all([searchParams, lerLoja(), lerCliente()]);
  const para = q.para === "sacola" ? "sacola" : "conta";
  if (cliente) redirect(`/${para}`);
  return (
    <>
      <Topo nome={loja.nome} voltar="Ver produtos" />
      <main className="fechamento conta-cliente">
        <h1>Entrar ou criar conta</h1>
        <p>A conta guarda seu endereço e mostra seus pedidos em qualquer aparelho. Se preferir, você pode pedir sem conta.</p>
        {q.falhou && <p role="alert" className="aviso erro">Não deu para entrar com o Google. Tente de novo{email && " ou use o e-mail"}.</p>}
        <section className="passo">
          {google && <a className="botao claro grande largo" href={`/entrar/google?para=${para}`}>Entrar com o Google</a>}
          {google && email && <p className="ou">ou com um código no e-mail</p>}
          {email && <EntrarEmail para={para} />}
        </section>
        <p className="combinar">Veja <Link href="/privacidade">como cuidamos dos seus dados</Link>.</p>
      </main>
    </>
  );
}
