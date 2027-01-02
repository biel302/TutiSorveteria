import Link from "next/link";
import { Bike, ChevronRight } from "lucide-react";
import { marcarDevolvido, marcarPagamentoDevolvido, pausarLoja } from "../acoes";
import { Acao } from "@/components/painel/acao";
import { CartaoPedido } from "@/components/painel/cartao-pedido";
import { Filas } from "@/components/painel/filas";
import { reais } from "@/lib/dinheiro";
import { proximaEntrega, quandoChega } from "@/lib/janelas";
import { lerLoja, situacaoSite } from "@/lib/loja";
import { buscarPagamentosDoPedido, pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { expirarPedidos, pagamentosAMais, pedidosEmAndamento, pedidosParaDevolver } from "@/lib/pedidos";
import { exigirEquipe } from "@/lib/sessao";
import { after } from "next/server";

const FILAS = [
  { status: "novo", titulo: "Novos", vazio: "Nenhum pedido novo. Quando chegar, aparece aqui sozinho." },
  { status: "preparando", titulo: "Preparando", vazio: "Nada sendo preparado agora." },
  { status: "pronto", titulo: "Prontos", vazio: "Nada esperando cliente ou entregador." },
] as const;

export default async function Pedidos() {
  await exigirEquipe();
  if (pagamentoOnlineAtivo()) after(() => expirarPedidos(buscarPagamentosDoPedido));
  const [loja, pedidos, devolver, aMais] = await Promise.all([lerLoja(), pedidosEmAndamento(), pedidosParaDevolver(), pagamentosAMais()]);
  const situacao = situacaoSite(loja);
  const proxima = situacao.aberta ? proximaEntrega(loja) : null;
  const naRua = pedidos.filter((p) => p.status === "a_caminho").length;

  return (
    <>
      <h1 className="so-leitor">Pedidos</h1>
      <div className="faixa"><div className={situacao.aberta ? "estado aberta" : loja.pausada ? "estado pausada" : "estado"}>
        <p><b>{situacao.aberta ? "Recebendo pedidos" : "Não está recebendo pedidos"}</b> {proxima ? `Próxima entrega: ${quandoChega(proxima)}` : !loja.pausada && situacao.texto}</p>
        {loja.pausada
          ? <Acao acao={pausarLoja.bind(null, false)} semEspera>Voltar a receber</Acao>
          : <Acao className="botao claro" acao={pausarLoja.bind(null, true)} pergunta="Parar de receber pedidos pelo site? Só volta quando você tocar em Voltar a receber." confirmar="Sim, parar">Parar de receber</Acao>}
      </div>
      {naRua > 0 && (
        <Link href="/painel/entregas" className="na-rua"><Bike aria-hidden /> <span><b>{naRua === 1 ? "1 entrega está na rua" : `${naRua} entregas estão na rua`}</b> <span className="mais-texto">Toque para ver a rota</span></span> <ChevronRight aria-hidden /></Link>
      )}
      </div>

      {devolver.map((p) => (
        <div key={p.id} className="aviso erro devolver">
          <p>O pedido {p.id}, de {p.nome}, foi cancelado, mas está pago. Devolva {reais(p.total)} pelo aplicativo do Mercado Pago.</p>
          <Acao className="botao claro" acao={marcarDevolvido.bind(null, p.id)} pergunta={`Você já devolveu ${reais(p.total)} para ${p.nome} no Mercado Pago?`} confirmar="Sim, já devolvi">Já devolvi</Acao>
        </div>
      ))}

      {aMais.map((p) => (
        <div key={p.mp_id} className="aviso erro devolver">
          <p>Chegou um pagamento a mais, ou com valor errado, no pedido {p.pedido_id}, de {p.nome}. Devolva {reais(p.valor)} pelo aplicativo do Mercado Pago (pagamento {p.mp_id}).</p>
          <Acao className="botao claro" acao={marcarPagamentoDevolvido.bind(null, p.mp_id)} pergunta={`Você já devolveu ${reais(p.valor)} para ${p.nome} no Mercado Pago?`} confirmar="Sim, já devolvi">Já devolvi</Acao>
        </div>
      ))}

      <Filas filas={FILAS.map((f) => {
        const daqui = pedidos.filter((p) => p.status === f.status);
        return {
          id: f.status, titulo: f.titulo, quantos: daqui.length,
          conteudo: daqui.length ? daqui.map((p) => <CartaoPedido key={p.id} pedido={p} loja={loja.nome} />) : <p className="vazio">{f.vazio}</p>,
        };
      })} />
    </>
  );
}
