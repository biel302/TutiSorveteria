import { reais } from "./dinheiro.ts";
import { combinadoDe, quandoChega } from "./janelas.ts";
import type { Pedido } from "./pedido-tipos.ts";

export const linkWhatsApp = (telefone: string, texto: string) => `https://wa.me/55${telefone}?text=${encodeURIComponent(texto)}`;

export function textoSacola(itens: { nome: string; quantidade: number; preco: number }[], entrega?: { nome?: string; receber?: string; taxa?: number | null; desconto?: number; chega?: string; pagar?: string }): string {
  const linhas = itens.map((i) => `${i.quantidade}x ${i.nome}: ${reais(i.preco * i.quantidade)}`);
  const total = itens.reduce((s, i) => s + i.preco * i.quantidade, 0) - (entrega?.desconto ?? 0);
  const extras = [
    entrega?.desconto && `Desconto nos picolés: ${reais(entrega.desconto)}`,
    entrega?.taxa != null && `Entrega: ${reais(entrega.taxa)}`,
    entrega?.taxa != null && `Total: ${reais(total + entrega.taxa)}`,
    entrega?.receber, entrega?.chega, entrega?.pagar, entrega?.nome?.trim() && `Nome: ${entrega.nome.trim()}`,
  ].filter(Boolean) as string[];
  return ["Olá! Quero fazer este pedido:", "", ...linhas, "", `Total dos produtos: ${reais(total)}`, ...extras].join("\n");
}

/** Mensagem pronta que a equipe manda para o cliente em cada etapa. */
export function textoParaCliente(p: Pick<Pedido, "id" | "nome" | "status" | "tipo" | "entrega_de" | "entrega_ate">, loja: string): string {
  const ola = `Olá, ${p.nome.split(" ")[0]}! Aqui é da ${loja}.`;
  const combinado = combinadoDe(p);
  switch (p.status) {
    case "preparando": return `${ola} Já estamos preparando o seu pedido ${p.id}.${combinado ? ` A entrega é ${quandoChega(combinado)}.` : ""}`;
    case "a_caminho": return `${ola} O seu pedido ${p.id} saiu para entrega.`;
    case "pronto": return p.tipo === "entrega" ? `${ola} O seu pedido ${p.id} está pronto${combinado ? `. A entrega é ${quandoChega(combinado)}.` : " e sai para entrega daqui a pouco."}` : `${ola} O seu pedido ${p.id} está pronto. Pode vir buscar!`;
    case "cancelado": return `${ola} O seu pedido ${p.id} foi cancelado.`;
    default: return `${ola} É sobre o seu pedido ${p.id}.`;
  }
}
