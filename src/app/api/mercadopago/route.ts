import { assinaturaValida, buscarPagamento } from "@/lib/mercadopago";
import { registrarPagamento } from "@/lib/pedidos";

export async function POST(req: Request) {
  const { searchParams } = new URL(req.url);
  const dataId = searchParams.get("data.id");
  if (!assinaturaValida({ assinatura: req.headers.get("x-signature"), requestId: req.headers.get("x-request-id"), dataId }))
    return new Response("Assinatura inválida", { status: 401 });

  if (dataId && (searchParams.get("type") ?? "payment") === "payment") {
    // O aviso só diz qual pagamento mudou; o valor e a situação vêm da API.
    // Se falhar, o erro 500 faz o Mercado Pago avisar de novo.
    await registrarPagamento(await buscarPagamento(dataId));
  }
  return new Response("ok");
}
