import type { Metadata } from "next";
import { Fechamento } from "@/components/loja/fechamento";
import { Topo } from "@/components/loja/topo";
import { listarProdutos, listarSabores } from "@/lib/cardapio";
import { lerLoja, listarBairros, situacaoLoja } from "@/lib/loja";
import { pagamentoOnlineAtivo } from "@/lib/mercadopago";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sua sacola" };

export default async function PaginaSacola() {
  const [loja, produtos, sabores, bairros] = await Promise.all([lerLoja(), listarProdutos(), listarSabores(), listarBairros()]);
  return (
    <>
      <Topo nome={loja.nome} voltar="Escolher mais" />
      <Fechamento
        produtos={produtos.filter((p) => p.ativo)}
        sabores={[...sabores]}
        bairros={[...bairros]}
        whatsapp={loja.whatsapp}
        endereco={loja.endereco}
        pedidoMinimo={loja.pedido_minimo}
        situacao={situacaoLoja(loja)}
        onlineAtivo={pagamentoOnlineAtivo()}
      />
    </>
  );
}
