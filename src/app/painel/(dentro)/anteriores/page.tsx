import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CartaoPedido } from "@/components/painel/cartao-pedido";
import { lerLoja } from "@/lib/loja";
import { pedidosAnteriores } from "@/lib/pedidos";
import { exigirEquipe } from "@/lib/sessao";

export const metadata: Metadata = { title: "Pedidos terminados" };

export default async function Anteriores() {
  await exigirEquipe();
  const [loja, pedidos] = await Promise.all([lerLoja(), pedidosAnteriores()]);
  return (
    <>
      <Link href="/painel" className="botao claro voltar"><ArrowLeft aria-hidden /> Voltar para os pedidos</Link>
      <h1>Pedidos terminados e cancelados</h1>
      <h2>Os 60 mais recentes</h2>
      {!pedidos.length && <p className="vazio">Nenhum pedido terminado ainda.</p>}
      <div className="filas">{pedidos.map((p) => <CartaoPedido key={p.id} pedido={p} loja={loja.nome} antigo />)}</div>
    </>
  );
}
