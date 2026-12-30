import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, MessageCircle } from "lucide-react";
import { Atualizar } from "@/components/atualizar";
import { Pagar } from "@/components/loja/pagar";
import { Topo } from "@/components/loja/topo";
import { reais } from "@/lib/dinheiro";
import { lerLoja } from "@/lib/loja";
import { buscarPagamentosDoPedido, emAnalise, pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { NOME_PAGAMENTO, nomeStatus, type Status } from "@/lib/pedido-tipos";
import { buscarPedido, prazoParaPagar, registrarPagamento } from "@/lib/pedidos";
import { linkWhatsApp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Seu pedido", robots: { index: false } };

const ETAPAS: Status[] = ["novo", "preparando", "pronto", "concluido"];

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
  const atual = ETAPAS.indexOf(p.status);
  const emAndamento = p.status !== "concluido" && p.status !== "cancelado";

  return (
    <>
      {emAndamento && <Atualizar segundos={10} />}
      <Topo nome={loja.nome} voltar="Voltar ao cardápio" />
      <main className="fechamento pedido">
        <p className="numero">Pedido {p.id}</p>
        <h1 aria-live="polite">{nomeStatus(p.status, p.tipo)}</h1>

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
          <p>Falta só pagar. Depois do pagamento, a loja começa a preparar.</p>
          <Pagar token={token} />
        </>)}
        {p.status === "aguardando_pagamento" && !podePagar && !analisando && <p className="aviso">O tempo para pagar acabou. Faça um novo pedido, por favor.</p>}
        {p.status === "cancelado" && (
          <p className="aviso">{p.situacao_pagamento === "pago" ? "Seu pagamento foi recebido, mas o pedido está cancelado. A loja vai devolver o valor." : p.situacao_pagamento === "devolvido" ? "O valor foi devolvido." : "Este pedido não será preparado."}</p>
        )}
        {atual >= 0 && (
          <ol className="etapas">
            {ETAPAS.map((e, i) => (
              <li key={e} className={i < atual || p.status === "concluido" ? "feita" : i === atual ? "atual" : undefined} aria-current={i === atual ? "step" : undefined}>
                <span className="bolinha">{(i < atual || p.status === "concluido") && <Check aria-hidden />}</span>
                {nomeStatus(e, p.tipo)}
              </li>
            ))}
          </ol>
        )}
        {emAndamento && atual >= 0 && <p>Esta página se atualiza sozinha.</p>}

        <h2>O que você pediu</h2>
        <ul className="resumo">
          {p.itens.map((i, k) => (
            <li key={k}><span>{i.quantidade}x {i.nome}{i.sabores.length > 0 && <small>{i.sabores.join(", ")}</small>}</span><span>{reais(i.preco * i.quantidade)}</span></li>
          ))}
        </ul>
        <dl className="conta">
          {p.tipo === "entrega" && <div><dt>Entrega</dt><dd>{reais(p.taxa_entrega)}</dd></div>}
          <div className="total"><dt>Total</dt><dd>{reais(p.total)}</dd></div>
          <div><dt>Pagamento</dt><dd>{p.pagamento === "online" && p.situacao_pagamento === "pendente" ? "Pelo site, ainda não pago" : NOME_PAGAMENTO[p.pagamento]}</dd></div>
          <div><dt>{p.tipo === "entrega" ? "Entregar em" : "Buscar em"}</dt><dd>{p.tipo === "entrega" ? `${p.endereco}, ${p.bairro}` : loja.endereco || loja.nome}</dd></div>
        </dl>
        {loja.whatsapp && <a className="botao zap largo" href={linkWhatsApp(loja.whatsapp, `Olá! É sobre o meu pedido ${p.id}, em nome de ${p.nome}.`)} target="_blank" rel="noopener"><MessageCircle aria-hidden /> Falar com a loja</a>}
      </main>
    </>
  );
}
