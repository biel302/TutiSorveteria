import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { sql } from "./db.ts";
import { conferirSenha } from "./senha.ts";

export type Pessoa = { id: number; nome: string; usuario: string; dono: boolean };

const COOKIE = "tutti_painel";
const DIAS_CONECTADO = 30;
const MAX_POR_APARELHO = 8;
const MAX_POR_USUARIO = 50;
const NINGUEM = `${"0".repeat(32)}:${"0".repeat(128)}`;
const resumo = (t: string) => createHash("sha256").update(t).digest("hex");

/** Anota a tentativa antes de conferir a senha: tentativas simultâneas também contam. */
const podeTentar = (usuario: string, chave: string) => sql.begin(async (tx) => {
  await tx`select pg_advisory_xact_lock(hashtextextended(${usuario}, 2))`;
  await tx`delete from tentativas_login where em < now() - interval '15 minutes'`;
  const [n] = await tx<{ aparelho: number; usuario: number }[]>`
    select count(*) filter (where chave = ${chave})::int as aparelho, count(*)::int as usuario
    from tentativas_login where starts_with(chave, ${usuario + "|"})`;
  if (n!.aparelho >= MAX_POR_APARELHO || n!.usuario >= MAX_POR_USUARIO) return false;
  await tx`insert into tentativas_login (chave) values (${chave})`;
  return true;
});

/** Devolve a mensagem de erro, ou null se entrou. */
export async function entrar(usuario: string, senha: string): Promise<string | null> {
  usuario = usuario.trim().toLowerCase().slice(0, 60);
  // O último endereço é o que o servidor de hospedagem acrescentou; os anteriores o visitante pode inventar.
  const ip = (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
  if (!(await podeTentar(usuario, `${usuario}|${ip}`))) return "Muitas tentativas erradas. Espere 15 minutos e tente de novo.";

  const [p] = await sql<{ id: number; senha: string }[]>`select id, senha from equipe where usuario = ${usuario}`;
  // Mesmo trabalho com usuário inexistente, para o tempo de resposta não revelar quem existe.
  const certa = await conferirSenha(senha, p?.senha ?? NINGUEM);
  if (!p || !certa) return "Usuário ou senha errados. Confira e tente de novo.";
  await sql`delete from tentativas_login where starts_with(chave, ${usuario + "|"})`;

  const token = randomBytes(32).toString("base64url");
  const expira = new Date(Date.now() + DIAS_CONECTADO * 86_400_000);
  await sql`delete from sessoes where expira_em < now()`;
  await sql`insert into sessoes (id, equipe_id, expira_em) values (${resumo(token)}, ${p.id}, ${expira})`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires: expira, secure: process.env.SITE_URL?.startsWith("https://") ?? true,
  });
  return null;
}

export async function sair() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await sql`delete from sessoes where id = ${resumo(token)}`;
  jar.delete(COOKIE);
}

/** Desconecta a pessoa de todos os aparelhos, menos este. */
export async function encerrarOutrasSessoes(equipeId: number) {
  const atual = resumo((await cookies()).get(COOKIE)?.value ?? "");
  await sql`delete from sessoes where equipe_id = ${equipeId} and id <> ${atual}`;
}

const lerPessoa = cache(async (): Promise<Pessoa | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [p] = await sql<Pessoa[]>`
    select e.id, e.nome, e.usuario, e.dono from sessoes s join equipe e on e.id = s.equipe_id
    where s.id = ${resumo(token)} and s.expira_em > now()`;
  return p ?? null;
});

/** Toda página e toda ação do painel começa por uma destas duas (tests/painel-protegido.test.ts confere). */
export async function exigirEquipe(): Promise<Pessoa> {
  return (await lerPessoa()) ?? redirect("/painel/entrar");
}
export async function exigirDono(): Promise<Pessoa> {
  const p = await exigirEquipe();
  if (!p.dono) redirect("/painel");
  return p;
}
