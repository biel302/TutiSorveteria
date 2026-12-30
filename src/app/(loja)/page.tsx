import { after } from "next/server";
import { AtSign, MapPin, MessageCircle } from "lucide-react";
import { Topo } from "@/components/loja/topo";
import { Vitrine } from "@/components/loja/vitrine";
import { listarCategorias, listarProdutos, listarSabores } from "@/lib/cardapio";
import { DIAS, lerLoja, situacaoLoja } from "@/lib/loja";
import { buscarPagamentosDoPedido, pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { expirarPedidos } from "@/lib/pedidos";
import { linkWhatsApp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const [loja, sabores, produtos, categorias] = await Promise.all([lerLoja(), listarSabores(), listarProdutos(), listarCategorias()]);
  // Devolve à vitrine o estoque de pedidos que não foram pagos.
  if (pagamentoOnlineAtivo()) after(() => expirarPedidos(buscarPagamentosDoPedido));

  return (
    <>
      <Topo nome={loja.nome} situacao={situacaoLoja(loja)} />
      <Vitrine sabores={[...sabores]} produtos={produtos.filter((p) => p.ativo)} categorias={[...categorias]} />
      <footer className="rodape">
        <div>
          <h2>Venha tomar com a gente</h2>
          {loja.endereco && (
            <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loja.nome} ${loja.endereco}`)}`}><MapPin aria-hidden /> {loja.endereco}</a></p>
          )}
          {loja.whatsapp && <p><a href={linkWhatsApp(loja.whatsapp, "Olá! Vim pelo site.")}><MessageCircle aria-hidden /> Conversar no WhatsApp</a></p>}
          {loja.instagram && <p><a href={`https://www.instagram.com/${loja.instagram}`}><AtSign aria-hidden /> {loja.instagram} no Instagram</a></p>}
        </div>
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
