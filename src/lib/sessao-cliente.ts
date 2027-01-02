import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import type { Cliente } from "./cliente.ts";
import { sql } from "./db.ts";

const COOKIE = "tutti_cliente";
const DIAS = 180;
const resumo = (t: string) => createHash("sha256").update(t).digest("hex");
export const cookieSeguro = () => process.env.SITE_URL?.startsWith("https://") ?? true;

export async function conectarCliente(id: number) {
  const token = randomBytes(32).toString("base64url");
  const expira = new Date(Date.now() + DIAS * 86_400_000);
  await sql`delete from sessoes_cliente where expira_em < now()`;
  await sql`insert into sessoes_cliente (id, cliente_id, expira_em) values (${resumo(token)}, ${id}, ${expira})`;
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", expires: expira, secure: cookieSeguro() });
}

export async function desconectarCliente() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await sql`delete from sessoes_cliente where id = ${resumo(token)}`;
  jar.delete(COOKIE);
}

export const lerCliente = cache(async (): Promise<Cliente | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [c] = await sql<Cliente[]>`
    select c.id, c.email, c.nome, c.telefone, c.cidade_id, c.endereco, c.bairro, c.complemento
    from sessoes_cliente s join clientes c on c.id = s.cliente_id where s.id = ${resumo(token)} and s.expira_em > now()`;
  return c ?? null;
});

/** O último endereço é o que a hospedagem acrescentou; os anteriores o visitante pode inventar. */
export const ipDoVisitante = async () => (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
