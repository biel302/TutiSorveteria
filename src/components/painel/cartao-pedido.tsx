import { MessageCircle, Printer } from "lucide-react";
import { mudarPedido } from "@/app/painel/acoes";
import { reais } from "@/lib/dinheiro";
import { FUSO } from "@/lib/loja";
import { nomeStatus, type Pedido, type Status } from "@/lib/pedido-tipos";
import { mostrarTelefone } from "@/lib/telefone";
import { linkWhatsApp, textoParaCliente } from "@/lib/whatsapp";
import { Acao } from "./acao";

const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
const diaHora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function proximo(p: Pedido): { para: Status; botao: string } | null {
  if (p.situacao_pagamento === "devolvido") return null;
  const entrega = p.tipo === "entrega";
  if (p.status === "novo") return { para: "preparando", botao: "Começar a preparar" };
  if (p.status === "preparando") return { para: "pronto", botao: entrega ? "Saiu para entrega" : "Está pronto" };
  if (p.status === "pronto") return { para: "concluido", botao: entrega ? "Foi entregue" : "Cliente já levou" };
  return null;
}
const ANTERIOR: Partial<Record<Status, Status>> = { preparando: "novo", pronto: "preparando", concluido: "pronto" };

/** O que falta receber do cliente, dito do jeito que a equipe precisa ouvir. */
export function cobranca(p: Pedido): { texto: string; pago: boolean } {
  if (p.situacao_pagamento === "devolvido") return { texto: p.status === "cancelado" ? "Valor devolvido" : "Valor devolvido: não preparar. Cancele o pedido.", pago: false };
  if (p.pagamento === "online") return p.situacao_pagamento === "pago" ? { texto: `Já está pago (${reais(p.total)})`, pago: true } : { texto: "Pagamento não feito", pago: false };
  const como = { dinheiro: "em dinheiro", cartao: "no cartão", pix: "no Pix" }[p.pagamento];
  const troco = p.troco_para ? `. Separar ${reais(p.troco_para - p.total)} de troco para ${reais(p.troco_para)}` : "";
  return { texto: `Cobrar ${reais(p.total)} ${como}${troco}`, pago: false };
}

export function CartaoPedido({ pedido: p, loja, antigo }: { pedido: Pedido; loja: string; antigo?: boolean }) {
  const seguinte = proximo(p);
  const anterior = ANTERIOR[p.status];
  const conta = cobranca(p);
  return (
    <article className={`cartao ${p.status}`} aria-label={`Pedido ${p.id}`}>
      <header>
        <h3>Pedido {p.id}</h3>
        <p>{antigo ? `${diaHora.format(p.criado_em)}, ${nomeStatus(p.status, p.tipo).toLowerCase()}` : `Chegou às ${hora.format(p.criado_em)}`}</p>
      </header>
      <ul>
        {p.itens.map((i, k) => (
          <li key={k}><b>{i.quantidade}x</b> <span>{i.nome}{i.sabores.length > 0 && <strong>{i.sabores.join(" + ")}</strong>}</span></li>
        ))}
      </ul>
      {p.observacao && <p className="recado">Recado: {p.observacao}</p>}
      <p className={conta.pago ? "conta-pedido pago" : "conta-pedido"}>{conta.texto}</p>
      <p className="quem">
        <b>{p.nome}</b>, {mostrarTelefone(p.telefone)}<br />
        {p.tipo === "entrega" ? <>Entregar em: <b>{p.endereco}, {p.bairro}</b></> : "Vem buscar na loja"}
      </p>
      {seguinte && !antigo && <Acao className="botao largo principal" acao={mudarPedido.bind(null, p.id, p.status, seguinte.para)}>{seguinte.botao}</Acao>}
      <div className="extras">
        <a className="botao zap" href={linkWhatsApp(p.telefone, textoParaCliente(p, loja))} target="_blank" rel="noopener"><MessageCircle aria-hidden /> Avisar cliente</a>
        <a className="botao claro" href={`/painel/imprimir/${p.id}`} target="_blank"><Printer aria-hidden /> Imprimir</a>
        {anterior && <Acao className="botao claro" acao={mudarPedido.bind(null, p.id, p.status, anterior)}>Voltar etapa</Acao>}
        {!antigo && (
          <Acao
            className="botao claro perigo-leve"
            pergunta={`Cancelar o pedido ${p.id}, de ${p.nome}?${p.situacao_pagamento === "pago" ? " Ele já foi pago: você vai precisar devolver o dinheiro pelo Mercado Pago." : ""}`}
            confirmar="Sim, cancelar"
            acao={mudarPedido.bind(null, p.id, p.status, "cancelado")}
          >Cancelar</Acao>
        )}
      </div>
    </article>
  );
}
