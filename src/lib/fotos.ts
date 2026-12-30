import { z } from "zod";
import { sql, type Sql } from "./db.ts";

const MAXIMO = 1_500_000;

export async function lerFoto(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [f] = await sql<{ tipo: string; dados: Buffer }[]>`select tipo, dados from imagens where id = ${id}`;
  return f ?? null;
}

/** Descobre o tipo pelos primeiros bytes; o que o navegador declara não é confiável. */
export function tipoDaFoto(b: Buffer): string | null {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return "image/png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

// shortcut: fotos no Postgres (já reduzidas no navegador); mudar para storage se passar de algumas centenas.
export async function salvarFoto(tx: Sql, arquivo: File): Promise<string | null> {
  const dados = Buffer.from(await arquivo.arrayBuffer());
  const tipo = tipoDaFoto(dados);
  if (!tipo || dados.length > MAXIMO) return null;
  const [f] = await tx<{ id: string }[]>`insert into imagens (tipo, dados) values (${tipo}, ${dados}) returning id`;
  return f!.id;
}
