import { createHmac, timingSafeEqual } from "node:crypto";
import type { Pedido } from "./pedido-tipos.ts";

export type PagamentoMP = {
  id: number | string;
  status: string;
  external_reference: string | null;
  transaction_amount: number;
  currency_id: string;
};

/** O cliente começou a pagar, mas ainda não há resposta: Pix gerado ou cartão em análise. */
export const emAnalise = (pg: PagamentoMP) => ["pending", "in_process", "authorized"].includes(pg.status);

/** Validade do Pix, contada do fim do prazo do link. O Mercado Pago pede pelo menos 30 minutos. */
export const MINUTOS_PIX = 31;

const API = process.env.MP_API_URL ?? "https://api.mercadopago.com";

/** Sem token e segredo configurados, o site só oferece pagamento na hora. */
export const pagamentoOnlineAtivo = () => Boolean(process.env.MP_ACCESS_TOKEN && process.env.MP_WEBHOOK_SECRET);

async function chamar<T>(caminho: string, init?: RequestInit): Promise<T> {
  const r = await fetch(API + caminho, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json", ...init?.headers },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Mercado Pago respondeu ${r.status} em ${caminho.split("?")[0]}`);
  return r.json() as Promise<T>;
}

const comFuso = (d: Date) => new Date(d.getTime() - 3 * 3_600_000).toISOString().replace("Z", "-03:00");

/** Cria a página de pagamento (Pix e cartão) e devolve o endereço dela. */
export async function criarLinkPagamento(pedido: Pick<Pedido, "id" | "token" | "total">, loja: string, pagarAte: Date): Promise<string> {
  const site = process.env.SITE_URL;
  if (!site) throw new Error("Falta a variável SITE_URL (veja .env.example)");
  const volta = `${site}/pedido/${pedido.token}`;
  const r = await chamar<{ init_point: string }>("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items: [{ id: String(pedido.id), title: `${loja}, pedido ${pedido.id}`, quantity: 1, currency_id: "BRL", unit_price: pedido.total / 100 }],
      external_reference: pedido.token,
      back_urls: { success: volta, pending: volta, failure: volta },
      ...(site.startsWith("https://") && {
        auto_return: "approved",
        notification_url: `${site}/api/mercadopago?source_news=webhooks`,
      }),
      // Boleto leva dias para compensar: não serve para sorvete.
      payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "atm" }], installments: 1 },
      expires: true,
      expiration_date_to: comFuso(pagarAte),
      date_of_expiration: comFuso(new Date(pagarAte.getTime() + MINUTOS_PIX * 60_000)),
    }),
  });
  return r.init_point;
}

export const buscarPagamento = (id: string) => chamar<PagamentoMP>(`/v1/payments/${encodeURIComponent(id)}`);

export const buscarPagamentosDoPedido = async (token: string) =>
  (await chamar<{ results: PagamentoMP[] }>(`/v1/payments/search?external_reference=${encodeURIComponent(token)}`)).results;

/** Confere que o aviso veio mesmo do Mercado Pago (cabeçalho x-signature). */
export function assinaturaValida(p: { assinatura: string | null; requestId: string | null; dataId: string | null }): boolean {
  const segredo = process.env.MP_WEBHOOK_SECRET;
  const partes = Object.fromEntries((p.assinatura ?? "").split(",").map((x) => x.trim().split("=", 2)));
  if (!segredo || !partes.ts || !/^[0-9a-f]{64}$/i.test(partes.v1 ?? "")) return false;
  const texto = [
    p.dataId && `id:${p.dataId.toLowerCase()};`,
    p.requestId && `request-id:${p.requestId};`,
    `ts:${partes.ts};`,
  ].filter(Boolean).join("");
  const esperado = createHmac("sha256", segredo).update(texto).digest();
  return timingSafeEqual(esperado, Buffer.from(partes.v1!, "hex"));
}
