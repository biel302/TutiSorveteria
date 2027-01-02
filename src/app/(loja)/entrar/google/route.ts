import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { linkGoogle, loginGoogleAtivo } from "@/lib/google";
import { cookieSeguro } from "@/lib/sessao-cliente";

export async function GET(pedido: NextRequest) {
  if (!loginGoogleAtivo()) return new NextResponse(null, { status: 404 });
  const estado = randomBytes(24).toString("base64url"), prova = randomBytes(32).toString("base64url");
  const r = NextResponse.redirect(linkGoogle(estado, prova));
  const para = pedido.nextUrl.searchParams.get("para") === "sacola" ? "sacola" : "conta";
  r.cookies.set("tutti_google", `${estado}.${prova}.${para}`, { httpOnly: true, sameSite: "lax", path: "/entrar/google", maxAge: 600, secure: cookieSeguro() });
  return r;
}
