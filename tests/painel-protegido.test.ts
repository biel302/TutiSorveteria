import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

// A tela do painel ser protegida não protege a ação: cada função exportada é uma porta aberta na internet.
const PUBLICAS = ["fazerLogin", "fazerLogout"];
const SO_EQUIPE = ["mudarPedido", "sairComEntregas", "desfazerSaida", "mudarParada", "marcarDevolvido", "marcarPagamentoDevolvido", "pausarLoja", "somarEstoque", "contarEstoque", "mudarSabor"];

const acoes = readFileSync("src/app/painel/acoes.ts", "utf8").split(/^export async function /m).slice(1)
  .map((t) => ({ nome: t.match(/^\w+/)![0], primeira: t.split("\n")[1]!.trim() }))
  .filter((a) => !PUBLICAS.includes(a.nome));

test.each(acoes)("ação $nome começa conferindo quem é", ({ nome, primeira }) => {
  expect(primeira).toMatch(SO_EQUIPE.includes(nome) ? /await exigirEquipe\(\);$/ : /await exigirDono\(\);$/);
});

const paginas = globSync("src/app/painel/**/page.tsx").filter((p) => !p.includes("/entrar/"));
test.each(paginas)("página %s começa conferindo quem é", (p) => {
  expect(readFileSync(p, "utf8")).toMatch(/export default async function \w+\([^\n]*\{\n\s+(const eu = )?await exigir(Equipe|Dono)\(\);/);
});
