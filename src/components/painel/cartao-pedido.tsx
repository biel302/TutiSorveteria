import Link from "next/link";
import { Bike, Clock, MessageCircle, Phone, Printer, Store, X } from "lucide-react";
import { mudarPedido } from "@/app/painel/acoes";
import { reais } from "@/lib/dinheiro";
import { FUSO, minutosDesde } from "@/lib/loja";
import { combinadoDe, quandoChega } from "@/lib/janelas";
import { nomeStatus, type Pedido, type Status } from "@/lib/pedido-tipos";
import { mostrarTelefone } from "@/lib/telefone";
import { linkWhatsApp, textoParaCliente } from "@/lib/whatsapp";
import { Acao } from "./acao";
import { Conferencia } from "./conferencia";

const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
const diaHora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const LUGAR: Partial<Record<Status, string>> = { novo: "Novos", preparando: "Preparando", pronto: "Prontos", a_caminho: "Entregas" };

/** Botão principal de cada etapa e o que aparece depois do toque, junto de "Desfazer". */
function proximo(p: Pedido): { para: Status; botao: string; feito: string } | null {
  if (p.situacao_pagamento === "devolvido") return null;
  if (p.status === "novo") return { para: "preparando", botao: "Começar a preparar", feito: "em preparo" };
  if (p.status === "preparando") return { para: "pronto", botao: "Está pronto", feito: "pronto" };
  if (p.status === "pronto" && p.tipo === "retirada") return { para: "concluido", botao: "Cliente já levou", feito: "terminado" };
  if (p.status === "a_caminho") return { para: "concluido", botao: "Foi entregue", feito: "entregue" };
  return null;
}
function anterior(p: Pedido): { para: Status; botao: string; feito: string } | null {
  switch (p.status) {
    case "preparando": return { para: "novo", botao: "Voltar para Novos", feito: "voltou para Novos" };
    case "pronto": return { para: "preparando", botao: "Voltar para Preparando", feito: "voltou para Preparando" };
    case "a_caminho": return { para: "pronto", botao: "Voltar para Prontos", feito: "voltou para Prontos" };
    case "concluido": return p.tipo === "entrega" ? { para: "a_caminho", botao: "Ainda não foi entregue", feito: "voltou para Entregas" } : { para: "pronto", botao: "Voltar para Prontos", feito: "voltou para Prontos" };
    default: return null;
  }
}

/** O que falta receber do cliente, dito do jeito que a equipe precisa ouvir. */
export function cobranca(p: Pedido): { texto: string; pago: boolean } {
  if (p.situacao_pagamento === "devolvido") return { texto: p.status === "cancelado" ? "Valor devolvido" : "Valor devolvido: não preparar. Cancele o pedido.", pago: false };
  if (p.pagamento === "online") return p.situacao_pagamento === "pago" ? { texto: `Já está pago (${reais(p.total)})`, pago: true } : { texto: "Pagamento não feito", pago: false };
  const como = { dinheiro: "em dinheiro", cartao: "no cartão", pix: "no Pix" }[p.pagamento];
  if (p.status === "cancelado") return { texto: `Não cobrar (era ${reais(p.total)})`, pago: false };
  if (p.status === "concluido") return { texto: `Cobrado: ${reais(p.total)} ${como}`, pago: true };
  const troco = p.troco_para ? `. Separar ${reais(p.troco_para - p.total)} de troco para ${reais(p.troco_para)}` : "";
  return { texto: `Cobrar ${reais(p.total)} ${como}${troco}`, pago: false };
}

export const enderecoCompleto = (p: Pedido) => [p.endereco, p.bairro, p.cidade].filter(Boolean).join(", ");

/** Tudo que vai na sacola, com o presente no fim. */
export const naSacola = (p: Pedido) => [...p.itens, ...(p.brinde ? [{ nome: `${p.brinde} (PRESENTE, não cobrar)`, quantidade: 1 }] : [])];

/** "2 Picolé Máximo Clássico, 1 Pote Napolitano": para conferir a sacola na porta do cliente. */
export const itensEmLinha = (p: Pedido) => naSacola(p).map((i) => `${i.quantidade} ${i.nome}`).join(", ");

/** Botão que leva o pedido para a próxima etapa, com volta. */
export function Avancar({ pedido: p }: { pedido: Pedido }) {
  const seguinte = proximo(p);
  if (!seguinte) return null;
  return (
    <Acao
      className="botao largo principal" acao={mudarPedido.bind(null, p.id, p.status, seguinte.para)}
      feito={{ texto: `Pedido ${p.id} ${seguinte.feito}.`, desfazer: mudarPedido.bind(null, p.id, seguinte.para, p.status), pedido: { id: p.id, etapa: seguinte.para }, desfeito: { texto: `Pedido ${p.id} voltou para ${LUGAR[p.status]}.`, pedido: { id: p.id, etapa: p.status } } }}
    >{seguinte.botao}</Acao>
  );
}

/** Endereço e telefone só ocupam espaço até a hora de levar: antes disso ficam em "Mais opções". */
const resumido = (p: Pedido) => p.status === "novo" || p.status === "preparando" || (p.status === "pronto" && p.tipo === "retirada");

/** O que se usa de vez em quando fica guardado aqui. */
export function MaisOpcoes({ pedido: p, loja, terminado }: { pedido: Pedido; loja: string; terminado?: boolean }) {
  const volta = anterior(p);
  return (
    <details className="mais-opcoes" name="opcoes">
      <summary>Mais opções</summary>
      <div>
        {resumido(p) && <p className="quem"><span>{mostrarTelefone(p.telefone)}</span>{p.tipo === "entrega" && <><br />{enderecoCompleto(p)}{p.complemento && ` (${p.complemento})`}</>}</p>}
        {p.status !== "a_caminho" && <a className="botao claro" href={`tel:+55${p.telefone}`}><Phone aria-hidden /> Ligar</a>}
        {(terminado || p.status !== "preparando") && <a className="botao claro" href={`/painel/imprimir/${p.id}`} target="_blank"><Printer aria-hidden /> Imprimir etiqueta</a>}
        {volta && <Acao className="botao claro" acao={mudarPedido.bind(null, p.id, p.status, volta.para)} feito={{ texto: `Pedido ${p.id} ${volta.feito}.`, pedido: { id: p.id, etapa: volta.para } }}>{volta.botao}</Acao>}
        {!terminado && (
          <Acao
            className="botao claro perigo-leve"
            pergunta={`Cancelar o pedido ${p.id}, de ${p.nome}? Não dá para voltar atrás.${p.situacao_pagamento === "pago" ? " Ele já foi pago: você vai precisar devolver o dinheiro pelo Mercado Pago." : ""}`}
            confirmar="Sim, cancelar"
            acao={mudarPedido.bind(null, p.id, p.status, "cancelado")}
            feito={{ texto: `Pedido ${p.id} cancelado.`, avisar: linkWhatsApp(p.telefone, textoParaCliente({ ...p, status: "cancelado" }, loja)) }}
          >Cancelar pedido</Acao>
        )}
      </div>
    </details>
  );
}

export const AvisarCliente = ({ pedido: p, loja, texto = "Avisar cliente" }: { pedido: Pedido; loja: string; texto?: string }) => (
  <a className="botao zap" href={linkWhatsApp(p.telefone, textoParaCliente(p, loja))} target="_blank" rel="noopener"><MessageCircle aria-hidden /> {texto}</a>
);

function Espera({ desde }: { desde: Date }) {
  const minutos = minutosDesde(desde);
  const quanto = minutos < 1 ? "Chegou agora" : minutos < 60 ? `Há ${minutos} min` : `Desde as ${hora.format(desde)}`;
  return <p className={minutos >= 20 ? "espera muito" : minutos >= 10 ? "espera pouco" : "espera"}><Clock aria-hidden /> {quanto}</p>;
}

/** Com horário combinado, o que importa é quando sai, não há quanto tempo chegou. */
function Sai({ pedido: p }: { pedido: Pedido }) {
  const c = combinadoDe(p);
  if (!c) return <Espera desde={p.criado_em} />;
  const falta = -minutosAte(c.de);
  return <p className={falta >= 0 ? "espera muito" : falta >= -45 ? "espera pouco" : "espera"}><Clock aria-hidden /> {maiuscula(quandoChega(c))}</p>;
}
const minutosAte = (d: Date) => Math.round((d.getTime() - Date.now()) / 60_000);
const maiuscula = (t: string) => t[0]!.toUpperCase() + t.slice(1);

export function CartaoPedido({ pedido: p, loja, antigo }: { pedido: Pedido; loja: string; antigo?: boolean }) {
  const conta = cobranca(p);
  const entrega = p.tipo === "entrega";
  const separando = !antigo && p.status === "preparando";
  return (
    <article className={`cartao ${p.status}`} aria-label={`Pedido ${p.id}`} id={`pedido-${p.id}`} data-etapa={p.status}>
      <header>
        <h3>Pedido {p.id}</h3>
        {antigo ? <p className="espera">{diaHora.format(p.criado_em)}</p> : <Sai pedido={p} />}
      </header>
      <p className={p.status === "cancelado" ? "tipo cancelado" : entrega ? "tipo entrega" : "tipo"}>
        {p.status === "cancelado" ? <X aria-hidden /> : entrega ? <Bike aria-hidden /> : <Store aria-hidden />}
        {antigo ? nomeStatus(p.status, p.tipo) : <span><b>{p.nome}</b> {entrega ? `Entrega em ${p.cidade}` : "Vem buscar"}</span>}
      </p>
      {!separando && <ul>
        {naSacola(p).map((i, k) => (
          <li key={k}><b>{i.quantidade}x</b> <span>{i.nome}</span></li>
        ))}
      </ul>}
      {p.observacao && <p className="recado">Recado: {p.observacao}</p>}
      {!resumido(p) && <p className="quem">{antigo && <b>{p.nome} </b>}<span>{mostrarTelefone(p.telefone)}</span>{entrega && <><br />{enderecoCompleto(p)}{p.complemento && ` (${p.complemento})`}</>}</p>}
      <p className={conta.pago ? "conta-pedido pago" : "conta-pedido"}>{conta.texto}</p>
      {separando ? (<>
        <a className="botao claro largo" href={`/painel/imprimir/${p.id}`} target="_blank"><Printer aria-hidden /> Imprimir etiqueta</a>
        <Conferencia pedido={p.id} itens={naSacola(p)}><Avancar pedido={p} /></Conferencia>
      </>) : !antigo && <Avancar pedido={p} />}
      {!antigo && entrega && p.status === "pronto" && <Link href="/painel/entregas" className="botao largo principal">Ver entregas prontas</Link>}
      <div className="pe">
        {!antigo && p.status !== "novo" && <AvisarCliente pedido={p} loja={loja} />}
        <MaisOpcoes pedido={p} loja={loja} terminado={antigo} />
      </div>
    </article>
  );
}
