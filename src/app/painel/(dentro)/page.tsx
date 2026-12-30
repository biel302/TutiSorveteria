import Link from "next/link";
import { marcarDevolvido, pausarLoja } from "../acoes";
import { Atualizar } from "@/components/atualizar";
import { Acao } from "@/components/painel/acao";
import { Campainha } from "@/components/painel/campainha";
import { CartaoPedido } from "@/components/painel/cartao-pedido";
import { reais } from "@/lib/dinheiro";
import { lerLoja, situacaoLoja } from "@/lib/loja";
import { buscarPagamentosDoPedido, pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { expirarPedidos, pedidosEmAndamento, pedidosParaDevolver } from "@/lib/pedidos";
import { exigirEquipe } from "@/lib/sessao";
import { after } from "next/server";

const FILAS = [
  { status: "novo", titulo: "Novos", vazio: "Nenhum pedido novo. Quando chegar, aparece aqui sozinho." },
  { status: "preparando", titulo: "Preparando", vazio: "Nada sendo preparado." },
  { status: "pronto", titulo: "Prontos ou na rua", vazio: "Nada esperando o cliente." },
] as const;

export default async function Pedidos() {
  await exigirEquipe();
  if (pagamentoOnlineAtivo()) after(() => expirarPedidos(buscarPagamentosDoPedido));
  const [loja, pedidos, devolver] = await Promise.all([lerLoja(), pedidosEmAndamento(), pedidosParaDevolver()]);
  const situacao = situacaoLoja(loja);
  const novos = pedidos.filter((p) => p.status === "novo").length;

  return (
    <>
      <Atualizar segundos={8} />
      <div className="estado">
        <p className={situacao.aberta ? "aberta" : undefined}><b>{situacao.aberta ? "Recebendo pedidos" : "Não está recebendo pedidos"}</b> {situacao.texto}</p>
        {loja.pausada
          ? <Acao acao={pausarLoja.bind(null, false)}>Voltar a receber</Acao>
          : <Acao className="botao claro" acao={pausarLoja.bind(null, true)} pergunta="Parar de receber pedidos pelo site? Só volta quando você tocar em Voltar a receber." confirmar="Sim, parar">Parar de receber</Acao>}
        <Campainha novos={novos} />
      </div>

      {devolver.map((p) => (
        <div key={p.id} className="aviso erro devolver">
          <p>O pedido {p.id}, de {p.nome}, foi cancelado, mas está pago. Devolva {reais(p.total)} pelo aplicativo do Mercado Pago.</p>
          <Acao className="botao claro" acao={marcarDevolvido.bind(null, p.id)} pergunta={`Você já devolveu ${reais(p.total)} para ${p.nome} no Mercado Pago?`} confirmar="Sim, já devolvi">Já devolvi</Acao>
        </div>
      ))}

      <h1 className="so-leitor">Pedidos</h1>
      <div className="filas">
        {FILAS.map((f) => {
          const daqui = pedidos.filter((p) => p.status === f.status);
          return (
            <section key={f.status} aria-labelledby={f.status}>
              <h2 id={f.status}>{f.titulo} <span>{daqui.length}</span></h2>
              {daqui.length ? daqui.map((p) => <CartaoPedido key={p.id} pedido={p} loja={loja.nome} />) : <p className="vazio">{f.vazio}</p>}
            </section>
          );
        })}
      </div>
      <Link href="/painel/anteriores" className="botao claro">Ver pedidos terminados e cancelados</Link>
    </>
  );
}
