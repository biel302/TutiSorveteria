import { after } from "next/server";
import { AtSign, Bike, MapPin, MessageCircle, Store } from "lucide-react";
import { Instalar } from "@/components/instalar";
import { Topo } from "@/components/loja/topo";
import { UltimoPedido } from "@/components/loja/ultimo-pedido";
import { Vitrine } from "@/components/loja/vitrine";
import { listarCategorias, listarProdutos, listarSabores } from "@/lib/cardapio";
import { reais } from "@/lib/dinheiro";
import { DIAS, lerLoja, listarCidades, situacaoLoja, type Cidade } from "@/lib/loja";
import { buscarPagamentosDoPedido, pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { expirarPedidos } from "@/lib/pedidos";
import { semQuebra } from "@/lib/sem-quebra";
import { linkWhatsApp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

const lista = new Intl.ListFormat("pt-BR");

function precoDaEntrega(cidades: readonly Cidade[]) {
  const taxas = cidades.map((c) => c.taxa);
  const menor = Math.min(...taxas);
  if (Math.max(...taxas) === 0) return "Entrega grátis";
  return menor === Math.max(...taxas) ? `Entrega por ${reais(menor)}` : `Entrega a partir de ${reais(menor)}`;
}

export default async function Inicio() {
  const [loja, sabores, produtos, categorias, cidades] = await Promise.all([lerLoja(), listarSabores(), listarProdutos(), listarCategorias(), listarCidades()]);
  // Devolve à vitrine o estoque de pedidos que não foram pagos.
  if (pagamentoOnlineAtivo()) after(() => expirarPedidos(buscarPagamentosDoPedido));

  const situacao = situacaoLoja(loja);
  const porDia = DIAS.map((dia, i) => [dia, loja.horarios[i]?.join(" às ") ?? "fechado"] as const);
  const horarios = porDia.every(([, t]) => t === porDia[0]![1]) ? [["todos os dias", porDia[0]![1]] as const] : porDia;
  return (
    <>
      <Topo nome={loja.nome} situacao={situacao} />
      {!situacao.aberta && <p className="fechada-agora"><b>Agora não estamos recebendo pedidos pelo site.</b> {situacao.texto}. Você já pode ver o cardápio.</p>}
      <UltimoPedido />
      <section className="abertura">
        <div className="miolo">
          <div className="texto">
          <h1>{cidades.length ? "Sorvete, açaí e picolé na sua casa" : "Sorvete, açaí e picolé em Cosmópolis"}</h1>
          <ul className="como">
            {cidades.length > 0 && <li><Bike aria-hidden /><span><b>{precoDaEntrega(cidades)}</b> {lista.format(cidades.map((c) => c.nome))}{loja.prazo_entrega && `, em cerca de ${semQuebra(loja.prazo_entrega)}`}</span></li>}
            <li><Store aria-hidden /><span><b>Ou venha buscar</b> na loja, sem taxa{loja.prazo_retirada && `, em cerca de ${semQuebra(loja.prazo_retirada)}`}</span></li>
          </ul>
          <a href="#cardapio" className="botao grande">Ver o cardápio</a>
          </div>
          <img src="/copo-abertura.webp" alt="Copo de sorvete de morango com cerejas" width={700} height={620} fetchPriority="high" />
        </div>
      </section>
      <Vitrine sabores={[...sabores]} produtos={produtos.filter((p) => p.ativo)} categorias={[...categorias]} />
      <Instalar titulo={`${loja.nome} no seu celular`} texto="Instale o aplicativo e peça com um toque. É grátis e quase não ocupa espaço." />
      <footer className="rodape">
        <div className="miolo">
          <img src="/fachada.jpg" alt="Fachada da Tutti Gelato, com mesas na calçada" width={520} height={540} loading="lazy" className="fachada" />
          <div>
            <h2>Venha para a loja</h2>
            <p>Aqui tem self-service: você monta do seu jeito.</p>
            {loja.endereco && (
              <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loja.nome} ${loja.endereco}`)}`}><MapPin aria-hidden /> {loja.endereco}</a></p>
            )}
            {loja.whatsapp && <p><a href={linkWhatsApp(loja.whatsapp, "Olá! Vim pelo site.")}><MessageCircle aria-hidden /> Conversar no WhatsApp</a></p>}
            {loja.instagram && <p><a href={`https://www.instagram.com/${loja.instagram}`}><AtSign aria-hidden /> {loja.instagram} no Instagram</a></p>}
          </div>
          <table>
            <caption>Horários</caption>
            <tbody>
              {horarios.map(([dia, texto]) => (
                <tr key={dia}><th scope="row">{dia}</th><td>{texto}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </footer>
    </>
  );
}
