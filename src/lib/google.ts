import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

// Endereços trocáveis só para os testes.
const ENTRADA = () => process.env.GOOGLE_ENTRADA_URL ?? "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = () => process.env.GOOGLE_TOKEN_URL ?? "https://oauth2.googleapis.com/token";

export const loginGoogleAtivo = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.SITE_URL);
const volta = () => `${process.env.SITE_URL}/entrar/google/volta`;

export function linkGoogle(estado: string, prova: string): string {
  const u = new URL(ENTRADA());
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: volta(), response_type: "code", scope: "openid email profile",
    state: estado, nonce: estado, code_challenge: createHash("sha256").update(prova).digest("base64url"), code_challenge_method: "S256", prompt: "select_account",
  }).toString();
  return u.toString();
}

const Identidade = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]), aud: z.string(), exp: z.number(), nonce: z.string(),
  sub: z.string().min(1), email: z.email(), email_verified: z.literal(true), name: z.string().optional(),
});

/** Troca o código por quem a pessoa é. A resposta vem direto do Google por https, por isso a assinatura não precisa ser conferida de novo. */
export async function quemEntrou(codigo: string, estado: string, prova: string): Promise<{ googleId: string; email: string; nome: string }> {
  const r = await fetch(TOKEN(), {
    method: "POST",
    body: new URLSearchParams({ code: codigo, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: volta(), grant_type: "authorization_code", code_verifier: prova }),
    signal: AbortSignal.timeout(8000), cache: "no-store",
  });
  if (!r.ok) throw new Error(`Google respondeu ${r.status}`);
  const { id_token } = z.object({ id_token: z.string() }).parse(await r.json());
  const i = Identidade.parse(JSON.parse(Buffer.from(id_token.split(".")[1] ?? "", "base64url").toString()));
  if (i.aud !== process.env.GOOGLE_CLIENT_ID || i.exp * 1000 < Date.now() || !iguais(i.nonce, estado)) throw new Error("identidade não é para este site");
  return { googleId: i.sub, email: i.email.toLowerCase(), nome: i.name ?? "" };
}

export const iguais = (a: string, b: string) => a.length > 0 && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
