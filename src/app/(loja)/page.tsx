import { after } from "next/server";
import { AtSign, MapPin, MessageCircle } from "lucide-react";
import { Topo } from "@/components/loja/topo";
import { Vitrine } from "@/components/loja/vitrine";
import { listarCategorias, listarProdutos, listarSabores } from "@/lib/cardapio";
import { DIAS, lerLoja, listarBairros, situacaoLoja } from "@/lib/loja";
import { buscarPagamentosDoPedido, pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { expirarPedidos } from "@/lib/pedidos";
import { linkWhatsApp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const [loja, sabores, produtos, categorias, bairros] = await Promise.all([lerLoja(), listarSabores(), listarProdutos(), listarCategorias(), listarBairros()]);
  // Devolve à vitrine o estoque de pedidos que não foram pagos.
  if (pagamentoOnlineAtivo()) after(() => expirarPedidos(buscarPagamentosDoPedido));

  return (
    <>
      <Topo nome={loja.nome} situacao={situacaoLoja(loja)} />
      <section className="abertura">
        <div>
          <h1>Sorvete, açaí e picolé em Cosmópolis</h1>
          <p>{bairros.length ? "Peça pelo site e receba em casa, ou venha buscar na loja." : "Peça pelo site e venha buscar na loja."}</p>
          <a href="#cardapio" className="botao">Ver o cardápio</a>
        </div>
        <img src="/sorvete-na-loja.jpg" alt="Copo com sorvete de morango e cerejas" width={375} height={375} fetchPriority="high" />
      </section>
      <Vitrine sabores={[...sabores]} produtos={produtos.filter((p) => p.ativo)} categorias={[...categorias]} />
      <footer className="rodape">
        <div>
          <h2>Venha para a loja</h2>
          <p>Aqui tem self-service: você monta do seu jeito.</p>
          {loja.endereco && (
            <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loja.nome} ${loja.endereco}`)}`}><MapPin aria-hidden /> {loja.endereco}</a></p>
          )}
          {loja.whatsapp && <p><a href={linkWhatsApp(loja.whatsapp, "Olá! Vim pelo site.")}><MessageCircle aria-hidden /> Conversar no WhatsApp</a></p>}
          {loja.instagram && <p><a href={`https://www.instagram.com/${loja.instagram}`}><AtSign aria-hidden /> {loja.instagram} no Instagram</a></p>}
        </div>
        <img src="/fachada.jpg" alt="Fachada da Tutti Gelato, com mesas na calçada" width={520} height={540} loading="lazy" className="fachada" />
        <table>
          <caption>Horários</caption>
          <tbody>
            {DIAS.map((dia, i) => (
              <tr key={dia}><th scope="row">{dia}</th><td>{loja.horarios[i]?.join(" às ") ?? "fechado"}</td></tr>
            ))}
          </tbody>
        </table>
      </footer>
    </>
  );
}
