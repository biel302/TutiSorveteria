import { createHash, randomInt } from "node:crypto";
import { sql } from "./db.ts";
import type { Pedido } from "./pedido-tipos.ts";

export type Cliente = { id: number; email: string; nome: string; telefone: string; cidade_id: number | null; endereco: string; bairro: string; complemento: string };

const MINUTOS_CODIGO = 10;
const MAX_TENTATIVAS = 5;
const MAX_CODIGOS_POR_EMAIL = 3; // a cada 15 minutos
const MAX_CODIGOS_POR_APARELHO = 15; // por hora
const resumo = (t: string) => createHash("sha256").update(t).digest("hex");

export const arrumarEmail = (t: string) => t.trim().toLowerCase().slice(0, 200);

/** Cria o código de 6 números que vai por e-mail. Null se já pediram códigos demais. */
export const criarCodigo = (email: string, ip: string): Promise<string | null> => sql.begin(async (tx) => {
  await tx`select pg_advisory_xact_lock(hashtextextended(${email}, 3))`;
  await tx`delete from codigos_cliente where criado_em < now() - interval '1 day'`;
  const aparelho = resumo(ip);
  const [n] = await tx<{ email: number; aparelho: number }[]>`
    select count(*) filter (where email = ${email} and criado_em > now() - interval '15 minutes')::int as email,
      count(*) filter (where aparelho = ${aparelho} and criado_em > now() - interval '1 hour')::int as aparelho from codigos_cliente`;
  if (n!.email >= MAX_CODIGOS_POR_EMAIL || n!.aparelho >= MAX_CODIGOS_POR_APARELHO) return null;
  const codigo = String(randomInt(1_000_000)).padStart(6, "0");
  await tx`insert into codigos_cliente (email, aparelho, codigo) values (${email}, ${aparelho}, ${resumo(`${email}|${codigo}`)})`;
  return codigo;
});

/** Vale só o último código, uma vez. A tentativa é contada antes de conferir. */
export async function usarCodigo(email: string, codigo: string): Promise<boolean> {
  const [c] = await sql<{ id: number; codigo: string }[]>`
    update codigos_cliente set tentativas = tentativas + 1
    where id = (select max(id) from codigos_cliente where email = ${email})
      and not usado and tentativas < ${MAX_TENTATIVAS} and criado_em > now() - make_interval(mins => ${MINUTOS_CODIGO}) returning id, codigo`;
  if (c?.codigo !== resumo(`${email}|${codigo}`)) return false;
  return (await sql`update codigos_cliente set usado = true where id = ${c.id} and not usado returning 1`).length === 1;
}

/** Quem provou ser dono do e-mail, pelo código ou pelo Google, cai sempre na mesma conta. */
export async function acharOuCriar({ email, googleId = null, nome = "" }: { email: string; googleId?: string | null; nome?: string }): Promise<number> {
  if (googleId) {
    const [c] = await sql<{ id: number }[]>`select id from clientes where google_id = ${googleId}`;
    if (c) return c.id;
  }
  const [c] = await sql<{ id: number }[]>`
    insert into clientes (email, google_id, nome) values (${email}, ${googleId}, ${nome.slice(0, 80)})
    on conflict (email) do update set google_id = coalesce(excluded.google_id, clientes.google_id) returning id`;
  return c!.id;
}

/** O que foi usado no pedido já fica pronto para o próximo. */
export const guardarDoPedido = (id: number, p: { nome: string; telefone: string; cidade_id: number | null; endereco: string; bairro: string; complemento: string }) =>
  sql`update clientes set ${sql(p.cidade_id ? p : { nome: p.nome, telefone: p.telefone })} where id = ${id}`;

export const pedidosDoCliente = (id: number) => sql<Pick<Pedido, "id" | "token" | "criado_em" | "status" | "tipo" | "total">[]>`
  select id, token, criado_em, status, tipo, total from pedidos where cliente_id = ${id} order by id desc limit 30`;

export const apagarCliente = (id: number) => sql`delete from clientes where id = ${id}`;
