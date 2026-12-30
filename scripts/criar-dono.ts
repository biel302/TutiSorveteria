import { createInterface } from "node:readline/promises";
import { sql } from "../src/lib/db.ts";
import { criptografarSenha, validarSenha } from "../src/lib/senha.ts";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const nome = process.env.DONO_NOME ?? (await rl.question("Nome da pessoa: "));
const usuario = (process.env.DONO_USUARIO ?? (await rl.question("Usuário para entrar: "))).trim().toLowerCase();
const senha = process.env.DONO_SENHA ?? (await rl.question("Senha (8 letras ou mais): "));
rl.close();

const erro = validarSenha(senha);
if (erro || !usuario || !nome) {
  console.error(erro ?? "Preencha nome e usuário.");
  process.exit(1);
}
await sql`insert into equipe (usuario, nome, senha, dono) values (${usuario}, ${nome}, ${await criptografarSenha(senha)}, true)`;
console.log(`Pronto. Entre em /painel com o usuário "${usuario}".`);
await sql.end();
