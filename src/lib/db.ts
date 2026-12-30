import postgres from "postgres";

const guardado = globalThis as unknown as { sql?: postgres.Sql };

function conectar() {
  // O build só importa os módulos, sem consultar: pode rodar sem banco.
  const url = process.env.DATABASE_URL ?? (process.env.NEXT_PHASE === "phase-production-build" ? "postgres://build" : undefined);
  if (!url) throw new Error("Falta a variável DATABASE_URL (veja .env.example)");
  // prepare: false permite usar o pooler do Supabase
  return postgres(url, { prepare: false, max: 10, onnotice: () => {} });
}

/** Conexão única por processo; guardada no globalThis para sobreviver ao hot reload. */
export const sql = (guardado.sql ??= conectar());
export type Sql = postgres.Sql | postgres.TransactionSql;
