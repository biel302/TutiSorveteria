import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, MessageCircle } from "lucide-react";
import { Atualizar } from "@/components/atualizar";
import { Pagar } from "@/components/loja/pagar";
import { DesenhoProduto } from "@/components/desenhos";
import { PedirDeNovo } from "@/components/loja/pedir-de-novo";
import { Topo } from "@/components/loja/topo";
import { reais } from "@/lib/dinheiro";
import { combinadoDe, quandoChega } from "@/lib/janelas";
import { previsao } from "@/lib/previsao";
import { semQuebra } from "@/lib/sem-quebra";
import { FUSO, lerLoja } from "@/lib/loja";
import { buscarPagamentosDoPedido, emAnalise, pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { nomePagamento, nomeStatus, type Pedido, type Status, type Tipo } from "@/lib/pedido-tipos";
import { buscarPedido, pedidosParaBrinde, prazoParaPagar, registrarPagamento } from "@/lib/pedidos";
import { mostrarTelefone } from "@/lib/telefone";
import { linkWhatsApp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Seu pedido", robots: { index: false } };

const ETAPAS: Record<Tipo, Status[]> = {
  retirada: ["novo", "preparando", "pronto", "concluido"],
  entrega: ["novo", "preparando", "pronto", "a_caminho", "concluido"],
};

function titulo(p: Pedido, primeiroNome: string): string {
  switch (p.status) {
    case "aguardando_pagamento": return "Falta só pagar";
    case "novo": return `Recebemos seu pedido, ${primeiroNome}!`;
    case "preparando": return "Estamos preparando";
    case "pronto": return p.tipo === "entrega" ? "Está pronto e já vai sair" : "Está pronto, pode vir!";
    case "a_caminho": return "Seu pedido está a caminho";
    case "concluido": return "Bom apetite!";
    case "cancelado": return "Este pedido foi cancelado";
  }
}

const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });

export default async function PaginaPedido({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const loja = await lerLoja();
  let p = await buscarPedido({ token });
  if (!p) notFound();

  // O aviso do Mercado Pago pode atrasar ou falhar: quem está olhando a página também confere.
  let analisando = false;
  if (p.status === "aguardando_pagamento" && pagamentoOnlineAtivo()) {
    try {
      const pagamentos = await buscarPagamentosDoPedido(token);
      for (const pg of pagamentos) await registrarPagamento(pg);
      analisando = pagamentos.some(emAnalise);
      p = (await buscarPedido({ token }))!;
    } catch (e) {
      console.error("Falha ao conferir pagamento", e);
    }
  }
  const podePagar = p.status === "aguardando_pagamento" && (await prazoParaPagar(token)) !== null;
  const atual = ETAPAS[p.tipo].indexOf(p.status);
  const prazo = p.tipo === "entrega" ? loja.prazo_entrega : loja.prazo_retirada;
  const combinado = combinadoDe(p);
  const deNovo = p.itens.flatMap((i) => (i.produto_id ? [{ produtoId: i.produto_id, quantidade: i.quantidade }] : []));
  // Só para quem acabou de pedir com este telefone; o endereço da página é secreto.
  const feitos = loja.brinde && !p.brinde && p.status !== "cancelado" ? await pedidosParaBrinde(p.telefone) + (p.status === "concluido" ? 0 : 1) : 0;
  const faltam = loja.brinde_pedidos - feitos;
  // O pedido recebido já é um passo cumprido; os outros só quando o seguinte começa.
  const feita = (i: number) => i < atual || p.status === "concluido" || (i === 0 && atual === 0);
  const emAndamento = p.status !== "concluido" && p.status !== "cancelado";

  return (
    <>
      {emAndamento && <Atualizar segundos={10} />}
      <Topo nome={loja.nome} voltar="Ver produtos" />
      <main className="fechamento pedido">
        <header>
          <DesenhoProduto linha="sorvete" />
          <div><p>Pedido {p.id}</p><h1 aria-live="polite">{titulo(p, p.nome.split(" ")[0]!)}</h1></div>
        </header>

        {p.status === "aguardando_pagamento" && analisando && (<>
          <p className="aviso">Estamos esperando a confirmação do seu pagamento. Se você já pagou, não pague de novo: esta página avisa assim que confirmar.</p>
          {podePagar && (
            <details>
              <summary>Não terminei de pagar. Quero tentar de novo</summary>
              <Pagar token={token} />
            </details>
          )}
        </>)}
        {podePagar && !analisando && (<>
          <p>Depois do pagamento, a loja começa a preparar.</p>
          <Pagar token={token} />
        </>)}
        {p.status === "aguardando_pagamento" && !podePagar && !analisando && <p className="aviso">O tempo para pagar acabou. Faça um novo pedido, por favor.</p>}
        {p.status === "cancelado" && (
          <p className="aviso">{p.situacao_pagamento === "pago" ? "Seu pagamento foi recebido, mas o pedido está cancelado. A loja vai devolver o valor." : p.situacao_pagamento === "devolvido" ? "O valor foi devolvido." : "Este pedido não será preparado."}</p>
        )}
        {atual >= 0 && emAndamento && combinado && <p className="previsao">Seu pedido chega <b>{quandoChega(combinado)}</b></p>}
        {atual >= 0 && emAndamento && !combinado && prazo && !(p.tipo === "retirada" && p.status === "pronto") && (
          <p className="previsao">{p.tipo === "entrega" ? "Deve chegar" : "Deve ficar pronto"} <b>{(p.pagamento !== "online" && previsao(prazo, p.criado_em)) || `em cerca de ${semQuebra(prazo)}`}</b></p>
        )}
        {atual >= 0 && (
          <section className="passo"><ol className="etapas">
            {ETAPAS[p.tipo].map((e, i) => (
              <li key={e} className={feita(i) ? (i === atual ? "feita atual" : "feita") : i === atual ? "atual" : undefined} aria-current={i === atual ? "step" : undefined}>
                <span className="bolinha">{feita(i) && <Check aria-hidden />}</span>
                {nomeStatus(e, p.tipo)}
              </li>
            ))}
          </ol>
          {emAndamento && <p className="onde">Recebido às {hora.format(p.criado_em)}. Esta página se atualiza sozinha.</p>}</section>
        )}

        {p.brinde && p.status !== "cancelado" && <p className="ganhe">Este pedido leva um presente: <b>{p.brinde}</b>. Obrigado por comprar com a gente!</p>}
        {feitos > 0 && <p className="ganhe">{faltam > 0 ? <>{p.status === "concluido" ? "" : "Contando com este, "}{faltam === 1 ? "falta 1 pedido" : `faltam ${faltam} pedidos`} para ganhar <b>{loja.brinde}</b>.</> : <>No próximo pedido você ganha <b>{loja.brinde}</b>.</>}</p>}
        {(p.status === "concluido" || p.status === "cancelado") && deNovo.length > 0 && <PedirDeNovo itens={deNovo} />}

        <section className="passo"><h2>O que você pediu</h2>
        <ul className="resumo">
          {p.itens.map((i, k) => (
            <li key={k}><span>{i.quantidade}x {i.nome}</span><span className="valor">{reais(i.preco * i.quantidade)}</span></li>
          ))}
        </ul>
        <dl className="conta">
          {p.desconto > 0 && <div><dt>Desconto nos picolés</dt><dd>−{reais(p.desconto)}</dd></div>}
          {p.tipo === "entrega" && <div><dt>Entrega</dt><dd>{p.taxa_entrega ? reais(p.taxa_entrega) : "grátis"}</dd></div>}
          <div className="total"><dt>Total</dt><dd>{reais(p.total)}</dd></div>
          <div className="texto"><dt>Pagamento</dt><dd>{p.pagamento === "online" && p.situacao_pagamento === "pendente" ? "Pelo site, ainda não pago" : nomePagamento(p.pagamento, p.tipo)}{p.pagamento === "dinheiro" && (p.troco_para ? `, troco para ${reais(p.troco_para)}` : ", sem precisar de troco")}</dd></div>
          <div className="texto embaixo"><dt>{p.tipo === "entrega" ? "Entregar em" : "Buscar em"}</dt><dd>{p.tipo === "entrega" ? [p.endereco, p.bairro, p.cidade].filter(Boolean).join(", ") : loja.endereco || loja.nome}</dd></div>
          <div className="texto"><dt>Seu telefone</dt><dd className="inteiro">{mostrarTelefone(p.telefone)}</dd></div>
        </dl></section>
        {emAndamento && p.pagamento !== "online" && <p className="combinar">{p.tipo === "entrega" ? "Você só paga quando o pedido chegar." : "Você só paga quando vier buscar."}</p>}
        {loja.whatsapp && emAndamento && <p className="combinar">Precisa mudar ou cancelar o pedido? Fale com a loja.</p>}
        {loja.whatsapp && <a className="botao zap largo" href={linkWhatsApp(loja.whatsapp, `Olá! É sobre o meu pedido ${p.id}, em nome de ${p.nome}.`)} target="_blank" rel="noopener"><MessageCircle aria-hidden /> Falar com a loja</a>}
      </main>
    </>
  );
}
