import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Imprimir } from "@/components/painel/imprimir";
import { cobranca, enderecoCompleto } from "@/components/painel/cartao-pedido";
import { reais } from "@/lib/dinheiro";
import { FUSO, lerLoja } from "@/lib/loja";
import { combinadoDe, dataDaEntrega } from "@/lib/janelas";
import { buscarPedido } from "@/lib/pedidos";
import { exigirEquipe } from "@/lib/sessao";
import { mostrarTelefone } from "@/lib/telefone";

export const metadata: Metadata = { title: "Imprimir pedido" };

export default async function Cupom({ params }: { params: Promise<{ id: string }> }) {
  await exigirEquipe();
  const id = Number((await params).id);
  const [loja, p] = await Promise.all([lerLoja(), Number.isSafeInteger(id) && id > 0 && id < 2 ** 31 ? buscarPedido({ id }) : null]);
  if (!p) notFound();
  const combinado = combinadoDe(p);
  return (
    <main className="cupom">
      <h1>Pedido <b>{p.id}</b></h1>
      <p className="para"><b>{p.nome}</b>{p.cidade && <><br />{p.cidade}</>}</p>
      <p>{loja.nome}<br />{p.criado_em.toLocaleString("pt-BR", { timeZone: FUSO, dateStyle: "short", timeStyle: "short" })}</p>
      {combinado && <p><b>Entregar {dataDaEntrega(combinado)}</b></p>}
      <hr />
      <ul>{p.itens.map((i, k) => <li key={k}><b>{i.quantidade}x {i.nome}</b> {reais(i.preco * i.quantidade)}</li>)}{p.brinde && <li><b>1x {p.brinde} (presente)</b></li>}</ul>
      {p.observacao && <p><b>Recado: {p.observacao}</b></p>}
      <hr />
      {p.desconto > 0 && <p>Desconto nos picolés: −{reais(p.desconto)}</p>}
      {p.tipo === "entrega" && <p>Entrega: {p.taxa_entrega ? reais(p.taxa_entrega) : "grátis"}</p>}
      <p><b>Total: {reais(p.total)}</b></p>
      <p><b>{cobranca(p).texto}</b></p>
      <hr />
      <p>{mostrarTelefone(p.telefone)}<br />{p.tipo === "entrega" ? <>{enderecoCompleto(p)}{p.complemento && <><br /><b>{p.complemento}</b></>}</> : "Vem buscar na loja"}</p>
      <Imprimir />
    </main>
  );
}
