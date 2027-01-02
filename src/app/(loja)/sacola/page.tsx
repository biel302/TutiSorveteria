import type { Metadata } from "next";
import { Fechamento } from "@/components/loja/fechamento";
import { Topo } from "@/components/loja/topo";
import { listarProdutos } from "@/lib/cardapio";
import { proximasEntregas, quandoChega } from "@/lib/janelas";
import { loginEmailAtivo } from "@/lib/email";
import { loginGoogleAtivo } from "@/lib/google";
import { lerLoja, listarCidades, situacaoSite } from "@/lib/loja";
import { pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { lerCliente } from "@/lib/sessao-cliente";
import { mostrarTelefone } from "@/lib/telefone";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sua sacola" };

export default async function PaginaSacola() {
  const [loja, produtos, cidades, cliente] = await Promise.all([lerLoja(), listarProdutos(), listarCidades(), lerCliente()]);
  const { frete_gratis, picoles_minimo, picoles_desconto, brinde, brinde_pedidos } = loja;
  return (
    <>
      <Topo nome={loja.nome} voltar="Escolher mais" />
      <Fechamento
        produtos={produtos.filter((p) => p.ativo)}
        cidades={[...cidades]}
        whatsapp={loja.whatsapp}
        endereco={loja.endereco}
        retirada={loja.retirada}
        pedidoMinimo={loja.pedido_minimo}
        prazos={{ entrega: loja.prazo_entrega, retirada: loja.prazo_retirada }}
        situacao={situacaoSite(loja)}
        saidas={proximasEntregas(loja).map((s) => ({ de: s.de.toISOString(), texto: quandoChega(s) }))}
        promocoes={{ frete_gratis, picoles_minimo, picoles_desconto, brinde, brinde_pedidos }}
        conta={cliente && { nome: cliente.nome, telefone: cliente.telefone && mostrarTelefone(cliente.telefone), ...(cliente.endereco && { cidadeId: cliente.cidade_id, endereco: cliente.endereco, bairro: cliente.bairro, complemento: cliente.complemento }) }}
        podeEntrar={!cliente && (loginEmailAtivo() || loginGoogleAtivo())}
        onlineAtivo={pagamentoOnlineAtivo()}
      />
    </>
  );
}
