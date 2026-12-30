import type { Metadata } from "next";
import { Fechamento } from "@/components/loja/fechamento";
import { Topo } from "@/components/loja/topo";
import { listarProdutos, listarSabores } from "@/lib/cardapio";
import { lerLoja, listarCidades, situacaoLoja } from "@/lib/loja";
import { pagamentoOnlineAtivo } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sua sacola" };

export default async function PaginaSacola() {
  const [loja, produtos, sabores, cidades] = await Promise.all([lerLoja(), listarProdutos(), listarSabores(), listarCidades()]);
  return (
    <>
      <Topo nome={loja.nome} voltar="Escolher mais" />
      <Fechamento
        produtos={produtos.filter((p) => p.ativo)}
        sabores={[...sabores]}
        cidades={[...cidades]}
        whatsapp={loja.whatsapp}
        endereco={loja.endereco}
        pedidoMinimo={loja.pedido_minimo}
        prazos={{ entrega: loja.prazo_entrega, retirada: loja.prazo_retirada }}
        situacao={situacaoLoja(loja)}
        onlineAtivo={pagamentoOnlineAtivo()}
      />
    </>
  );
}
