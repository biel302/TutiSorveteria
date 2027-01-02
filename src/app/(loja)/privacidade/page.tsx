import type { Metadata } from "next";
import { Topo } from "@/components/loja/topo";
import { lerLoja } from "@/lib/loja";
import { linkWhatsApp } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Seus dados" };
export const dynamic = "force-dynamic";

export default async function Privacidade() {
  const loja = await lerLoja();
  return (
    <>
      <Topo nome={loja.nome} voltar="Ver produtos" />
      <main className="fechamento conta-cliente">
        <h1>Como cuidamos dos seus dados</h1>
        <section className="passo"><h2>O que guardamos</h2>
          <p>Ao fazer um pedido: nome, telefone, endereço de entrega e o que você comprou. Se criar uma conta: também o seu e-mail. Quem entra com o Google nos passa só o nome e o e-mail; nunca vemos a sua senha.</p></section>
        <section className="passo"><h2>Para que usamos</h2>
          <p>Para preparar, entregar e cobrar o pedido, falar com você sobre ele e contar os pedidos quando há presente para cliente fiel. Não vendemos seus dados.</p></section>
        <section className="passo"><h2>Com quem dividimos</h2>
          <p>Com o Google Maps, o endereço da entrega, sem o seu nome, para achar o caminho. Com o Mercado Pago, o que for preciso para o pagamento, se você pagar pelo site. Com as empresas que hospedam o site e enviam os e-mails.</p></section>
        <section className="passo"><h2>Neste aparelho</h2>
          <p>A sacola, o último pedido e o endereço ficam guardados no seu aparelho, para você não escrever tudo de novo. Usamos cookies só para manter você na sua conta.</p></section>
        <section className="passo"><h2>Ver, corrigir ou apagar</h2>
          <p>Em Minha conta você vê seus dados e pode apagar a conta. {loja.whatsapp ? <>Para qualquer outro pedido, <a href={linkWhatsApp(loja.whatsapp, "Olá! Quero falar sobre os meus dados no site.")}>fale com a loja pelo WhatsApp</a>.</> : "Para qualquer outro pedido, fale com a loja."} Os pedidos já feitos ficam registrados, porque a loja precisa deles para as contas.</p></section>
      </main>
    </>
  );
}
