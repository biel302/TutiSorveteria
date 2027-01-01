// Cardápio de EXEMPLO. Os produtos aparecem nas fotos da loja; preços, quantidades e tamanhos dos potes de açaí são inventados.
// Por isso a loja fica pausada: ninguém compra por um preço errado.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { sql } from "../src/lib/db.ts";
import type { Linha } from "../src/lib/linhas.ts";
import { tipoDaFoto } from "../src/lib/fotos.ts";

const [{ existe } = { existe: false }] = await sql<{ existe: boolean }[]>`select exists(select 1 from produtos) as existe`;
if (existe) {
  console.log("Já existem produtos cadastrados. Nada foi alterado.");
} else {
  await sql.begin(async (tx) => {
    // linha, nome, descrição, preço, estoque, foto
    const cardapio: [Linha, string, string, number, number, string?][] = [
      ["sorvete", "Pote Napolitano", "Tradicional Sergel, 2 litros", 3500, 10],
      ["sorvete", "Pote Morango do Nordeste", "Sergel, 2 litros", 3700, 10],
      ["sorvete", "Pote Chocolate com pedaços", "Sergel, 2 litros", 3700, 10],
      ["sorvete", "Pote Leitinho trufado", "Premium Sergel, 2 litros", 3900, 10],
      ["acai", "Pote de açaí de 500 ml", "Açaí PolpaNorte", 1800, 10],
      ["acai", "Pote de açaí de 1 litro", "Açaí PolpaNorte", 3200, 10],
      ["acai", "Pote de açaí de 2 litros", "Açaí PolpaNorte", 5800, 10],
      ...[["Clássico", "maximo-classico"], ["Cookies & Cream", "maximo-cookies"], ["Amendoim", "maximo-amendoim"], ["Pistache italiano", "maximo-pistache"], ["Iogurte com amarena", "maximo-amarena"], ["Gianduia"]]
        .map(([nome, foto]): [Linha, string, string, number, number, string?] => ["picole", `Picolé Máximo ${nome}`, "Sergel, 90 g", 1200, 20, foto]),
      ...[["Iogurte", "light-iogurte"], ["Mousse de limão", "light-limao"], ["Açaí com guaraná", "light-acai"]]
        .map(([nome, foto]): [Linha, string, string, number, number, string?] => ["picole", `Picolé Light ${nome}`, "Sergel, 60 g", 600, 20, foto]),
    ];
    const fotos = new Map<string, string>();
    for (const foto of new Set(cardapio.flatMap((p) => p[5] ?? []))) {
      const arquivo = new URL(`fotos/${foto}.webp`, import.meta.url);
      const dados = await readFile(fileURLToPath(arquivo));
      const [f] = await tx<{ id: string }[]>`insert into imagens (tipo, dados) values (${tipoDaFoto(dados)!}, ${dados}) returning id`;
      fotos.set(foto, f!.id);
    }
    await tx`insert into produtos ${tx(
      cardapio.map(([linha, nome, descricao, preco, estoque, foto], posicao) => ({ linha, nome, descricao, preco, estoque, posicao, imagem_id: (foto && fotos.get(foto)) ?? null })),
    )}`;
    await tx`update configuracao set pausada = true`;
  });
  console.log("Cardápio de exemplo criado, com a loja pausada. Acerte os preços em /painel/cardapio e depois toque em Voltar a receber.");
}
await sql.end();
