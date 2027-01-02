import { NextResponse, type NextRequest } from "next/server";
import { acharOuCriar } from "@/lib/cliente";
import { iguais, loginGoogleAtivo, quemEntrou } from "@/lib/google";
import { conectarCliente } from "@/lib/sessao-cliente";

export async function GET(pedido: NextRequest) {
  if (!loginGoogleAtivo()) return new NextResponse(null, { status: 404 });
  const [estado = "", prova = "", para] = (pedido.cookies.get("tutti_google")?.value ?? "").split(".");
  const q = pedido.nextUrl.searchParams;
  const ir = (caminho: string) => {
    const r = NextResponse.redirect(`${process.env.SITE_URL}${caminho}`);
    r.cookies.set("tutti_google", "", { path: "/entrar/google", maxAge: 0 });
    return r;
  };
  try {
    // Sem isto, alguém poderia conectar a vítima na conta de outra pessoa.
    if (!iguais(q.get("state") ?? "", estado)) throw new Error("estado diferente");
    await conectarCliente(await acharOuCriar(await quemEntrou(q.get("code") ?? "", estado, prova)));
  } catch (e) {
    console.error("Entrada com o Google falhou", e instanceof Error ? e.message : e);
    return ir(`/entrar?falhou=1${para === "sacola" ? "&para=sacola" : ""}`);
  }
  return ir(para === "sacola" ? "/sacola" : "/conta");
}
