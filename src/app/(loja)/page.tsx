import Link from "next/link";
import { after } from "next/server";
import { AtSign, Bike, Clock, Gift, MapPin, MessageCircle, ShieldCheck, Store } from "lucide-react";
import { Instalar } from "@/components/instalar";
import { Topo } from "@/components/loja/topo";
import { UltimoPedido } from "@/components/loja/ultimo-pedido";
import { DesenhoProduto } from "@/components/desenhos";
import { Vitrine } from "@/components/loja/vitrine";
import { listarProdutos } from "@/lib/cardapio";
import { reais } from "@/lib/dinheiro";
import { diaFalado, proximaEntrega, quandoChega } from "@/lib/janelas";
import { loginEmailAtivo } from "@/lib/email";
import { loginGoogleAtivo } from "@/lib/google";
import { LINHAS, NOME_LINHA } from "@/lib/linhas";
import { curta, DIAS, lerLoja, listarCidades, situacaoSite, type Cidade } from "@/lib/loja";
import { buscarPagamentosDoPedido, pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { lerCliente } from "@/lib/sessao-cliente";
import { expirarPedidos } from "@/lib/pedidos";
import { semQuebra } from "@/lib/sem-quebra";
import { campeoes } from "@/lib/vendas";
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
  const [loja, produtos, cidades, campeoesDeVenda, cliente] = await Promise.all([lerLoja(), listarProdutos(), listarCidades(), campeoes(), lerCliente()]);
  const conta = cliente ? "conta" as const : loginEmailAtivo() || loginGoogleAtivo() ? "entrar" as const : undefined;
  const { frete_gratis, picoles_minimo, picoles_desconto, brinde, brinde_pedidos } = loja;
  // Devolve à vitrine o estoque de pedidos que não foram pagos.
  if (pagamentoOnlineAtivo()) after(() => expirarPedidos(buscarPagamentosDoPedido));

  const ativos = produtos.filter((p) => p.ativo);
  const portas = LINHAS.map((linha) => ({ linha, precos: ativos.filter((p) => p.linha === linha).map((p) => p.preco) })).filter((l) => l.precos.length);
  const situacao = situacaoSite(loja);
  const proxima = situacao.aberta ? proximaEntrega(loja) : null;
  const faixas = loja.janelas.map((j) => `das ${curta(j.de)} às ${curta(j.ate)}`);
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loja.nome} ${loja.endereco}`)}`;
  const porDia = DIAS.map((dia, i) => [dia, loja.horarios[i]?.map(curta).join(" às ") ?? "fechado"] as const);
  const horarios = porDia.every(([, t]) => t === porDia[0]![1]) ? [["todos os dias", porDia[0]![1]] as const] : porDia;
  return (
    <>
      <a href="#cardapio" className="pular">Pular para os produtos</a>
      <Topo nome={loja.nome} situacao={situacao.aberta && !conta ? situacao : undefined} conta={conta} />
      {!situacao.aberta && <p className="fechada-agora"><b>{loja.pausada ? "Os pedidos pelo site estão pausados." : `Loja fechada. ${situacao.texto}.`}</b> Você já pode ver os produtos.</p>}
      <UltimoPedido />
      <main>
      <section className="abertura">
        <div className="miolo">
          <div className="texto">
            <h1>{cidades.length ? "Sorvete, açaí e picolé na sua casa" : "Sorvete, açaí e picolé para levar"}</h1>
            <ul className="como">
              {cidades.length > 0 && <li><Bike aria-hidden /><span><b>{precoDaEntrega(cidades)}{frete_gratis && cidades.some((c) => c.taxa) ? `, grátis a partir de ${reais(frete_gratis)}` : ""}</b> {lista.format(cidades.map((c) => c.nome))}{!faixas.length && loja.prazo_entrega && `, em cerca de ${semQuebra(loja.prazo_entrega)}`}</span></li>}
              {cidades.length > 0 && faixas.length > 0 && <li><Clock aria-hidden />{proxima
                ? <span><b>Peça até {diaFalado(proxima.de) === "hoje" ? "" : `${diaFalado(proxima.de)} às `}{curta(proxima.limite)}</b> e receba {quandoChega(proxima)}</span>
                : <span><b>Entregas</b> {lista.format(faixas)}</span>}</li>}
              {brinde && <li><Gift aria-hidden /><span><b>Ganhe {brinde}</b> depois de {brinde_pedidos === 1 ? "1 pedido" : `${brinde_pedidos} pedidos`}</span></li>}
              {loja.retirada && <li><Store aria-hidden /><span><b>Ou venha buscar</b> na loja, sem taxa{loja.prazo_retirada && `, em cerca de ${semQuebra(loja.prazo_retirada)}`}</span></li>}
            </ul>
          </div>
          <nav className="portas" aria-label="O que você quer?">
            {portas.map(({ linha, precos }) => (
              <a key={linha} href={`#${linha}`} className={`porta ${linha}`}>
                <DesenhoProduto linha={linha} />
                <strong>{NOME_LINHA[linha].plural}</strong>
                <span>{new Set(precos).size > 1 && "a partir de "}<b>{reais(Math.min(...precos))}</b></span>
              </a>
            ))}
          </nav>
        </div>
      </section>
      <Vitrine produtos={ativos} campeoes={campeoesDeVenda} promocoes={{ frete_gratis, picoles_minimo, picoles_desconto, brinde, brinde_pedidos }} />
      <section className="na-loja">
        <div className="miolo">
          <img src="/copo-abertura.webp" alt="Copo de sorvete de morango com cerejas" width={700} height={620} loading="lazy" />
          <div>
            <h2>Quer montar o seu? Venha para a loja</h2>
            <p>Copo, cascão e açaí montado do seu jeito são só no balcão, com self-service.</p>
            {loja.endereco && <p><a className="botao claro" href={mapa}><MapPin aria-hidden /> Como chegar</a></p>}
          </div>
        </div>
        <Instalar titulo={`${loja.nome} no seu celular`} texto="Instale o aplicativo e peça com um toque. É grátis e quase não ocupa espaço." />
      </section>
      </main>
      <footer className="rodape">
        <div className="miolo">
          <img src="/fachada.jpg" alt="Fachada da Tutti Gelato, com mesas na calçada" width={520} height={540} loading="lazy" className="fachada" />
          <div>
            <h2>Fale com a gente</h2>
            {loja.endereco && (
              <p><a href={mapa}><MapPin aria-hidden /> {loja.endereco}</a></p>
            )}
            {loja.whatsapp && <p><a href={linkWhatsApp(loja.whatsapp, "Olá! Vim pelo site.")}><MessageCircle aria-hidden /> Conversar no WhatsApp</a></p>}
            {loja.instagram && <p><a href={`https://www.instagram.com/${loja.instagram}`}><AtSign aria-hidden /> {loja.instagram} no Instagram</a></p>}
            <p><Link href="/privacidade"><ShieldCheck aria-hidden /> Seus dados</Link></p>
          </div>
          <table>
            <caption>Horários da loja</caption>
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
