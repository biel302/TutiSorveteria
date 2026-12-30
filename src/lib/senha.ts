import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derivar = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number) => Promise<Buffer>;

export function validarSenha(senha: string) {
  return senha.length >= 8 ? null : "A senha precisa ter 8 letras ou números, no mínimo.";
}

export async function criptografarSenha(senha: string) {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await derivar(senha, sal, 64)).toString("hex")}`;
}

export async function conferirSenha(senha: string, guardada: string) {
  const [sal = "", hash = ""] = guardada.split(":");
  return timingSafeEqual(await derivar(senha, Buffer.from(sal, "hex"), 64), Buffer.from(hash, "hex"));
}
