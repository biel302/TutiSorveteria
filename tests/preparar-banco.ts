import postgres from "postgres";
import { migrar } from "../scripts/migrar.ts";

/** Recria o banco de testes do zero. Recusa qualquer banco cujo nome não termine em _test. */
export default async function prepararBanco({ config }: { config: { env: Record<string, string> } }) {
  const url = config.env.DATABASE_URL!;
  if (!new URL(url).pathname.endsWith("_test")) throw new Error("O banco de testes precisa ter nome terminado em _test: ele é apagado.");
  const sql = postgres(url, { onnotice: () => {} });
  await sql.unsafe("drop schema public cascade; create schema public");
  await migrar(sql);
  await sql.end();
}
