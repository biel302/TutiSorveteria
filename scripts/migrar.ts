import { readdir, readFile } from "node:fs/promises";
import type { Sql } from "postgres";

const pasta = new URL("../db/migrations/", import.meta.url);

export async function migrar(sql: Sql) {
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(7355)`;
    await tx`create table if not exists migracoes (nome text primary key, em timestamptz not null default now())`;
    await tx`alter table migracoes enable row level security`;
    const feitas = new Set((await tx`select nome from migracoes`).map((l) => l.nome));
    for (const nome of (await readdir(pasta)).sort()) {
      if (feitas.has(nome)) continue;
      await tx.unsafe(await readFile(new URL(nome, pasta), "utf8"));
      await tx`insert into migracoes (nome) values (${nome})`;
      console.log("Migração aplicada:", nome);
    }
  });
}
