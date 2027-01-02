"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { buscarPagamentosDoPedido, criarLinkPagamento, pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { buscarPedido, criarPedido, expirarPedidos, prazoParaPagar, registrarPagamento, type NovoPedido } from "@/lib/pedidos";
import { guardarDoPedido } from "@/lib/cliente";
import { lerLoja } from "@/lib/loja";
import { lerCliente } from "@/lib/sessao-cliente";

/** Devolve para onde levar o cliente: página de pagamento ou acompanhamento. */
export async function fazerPedido(entrada: NovoPedido): Promise<{ url: string; erro?: undefined } | { erro: string }> {
  const onlineAtivo = pagamentoOnlineAtivo();
  if (onlineAtivo) after(() => expirarPedidos(buscarPagamentosDoPedido));
  const cliente = await lerCliente();
  const r = await criarPedido(entrada, { onlineAtivo, clienteId: cliente?.id });
  if (r.erro !== undefined) return r;
  if (cliente) after(async () => {
    const p = await buscarPedido({ token: r.token });
    if (p) await guardarDoPedido(cliente.id, { nome: p.nome, telefone: p.telefone, cidade_id: p.tipo === "entrega" ? entrada.cidadeId : null, endereco: p.endereco ?? "", bairro: p.bairro, complemento: p.complemento });
  });
  const acompanhar = `/pedido/${r.token}`;
  if (entrada.pagamento !== "online") return { url: acompanhar };
  // Pedido já está salvo: se o Mercado Pago falhar, a página dele tem o botão de pagar.
  return { url: (await linkDePagamento(r.token, true)) ?? acompanhar };
}

export async function pagarAgora(token: string): Promise<{ erro: string }> {
  const url = await linkDePagamento(token);
  if (url) redirect(url);
  return { erro: "Não conseguimos abrir o pagamento. Tente de novo em alguns instantes ou fale com a loja." };
}

async function linkDePagamento(token: string, novo = false): Promise<string | null> {
  try {
    // Quem já pagou e voltou não pode pagar duas vezes.
    if (!novo) for (const pg of await buscarPagamentosDoPedido(token)) await registrarPagamento(pg);
    const pedido = await buscarPedido({ token });
    if (pedido?.status !== "aguardando_pagamento") return `/pedido/${token}`;
    const prazo = await prazoParaPagar(token);
    if (!prazo) return null;
    return await criarLinkPagamento(pedido, (await lerLoja()).nome, prazo);
  } catch (e) {
    console.error("Falha ao abrir o pagamento", e);
    return null;
  }
}
