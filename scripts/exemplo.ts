// Cardápio de EXEMPLO. Os produtos aparecem nas fotos da loja; preços, quantidades e sabores do dia são inventados.
// Por isso a loja fica pausada: ninguém compra por um preço errado.
import { readFile } from "node:fs/promises";
import { sql } from "../src/lib/db.ts";

const [{ existe } = { existe: false }] = await sql<{ existe: boolean }[]>`select exists(select 1 from produtos) as existe`;
if (existe) {
  console.log("Já existem produtos cadastrados. Nada foi alterado.");
} else {
  await sql.begin(async (tx) => {
    const sabores = [
      ["Morango", "", "#f28a9b", null],
      ["Flocos", "Com pedaços de chocolate", "#faf3e3", "#4a2a1e"],
      ["Chocolate", "", "#6b3d2a", null],
      ["Creme", "", "#fbeebb", null],
      ["Leitinho trufado", "", "#fdf6ea", "#5b3324"],
      ["Morango do Nordeste", "Creme com recheio de morango", "#fdf0d8", "#c8202f"],
      ["Açaí", "", "#4c2348", null],
      ["Algodão-doce", "", "#a9dcf3", "#f5a3c4"],
    ].map(([nome, descricao, cor, cor_mescla], posicao) => ({ nome: nome!, descricao: descricao!, cor: cor!, cor_mescla: cor_mescla ?? null, posicao }));
    await tx`insert into sabores ${tx(sabores)}`;

    // nome, descrição, preço, sabores, desenho, estoque, foto
    const cardapio: [string, [string, string, number, number, string, number | null, string?][]][] = [
      ["Potes de 2 litros", [
        ["Pote Napolitano", "Tradicional Sergel, 2 litros", 3500, 0, "pote", 10, "napolitano"],
        ["Pote Morango do Nordeste", "Sergel, 2 litros", 3700, 0, "pote", 10, "morango-do-nordeste"],
        ["Pote Chocolate com pedaços", "Sergel, 2 litros", 3700, 0, "pote", 10, "chocolate-com-pedacos"],
        ["Pote Leitinho trufado", "Premium Sergel, 2 litros", 3900, 0, "pote", 10, "leitinho-trufado"],
      ]],
      ["Picolés Máximo", ["Clássico", "Cookies & Cream", "Amendoim", "Pistache italiano", "Gianduia", "Iogurte com amarena"]
        .map((nome) => [`Picolé Máximo ${nome}`, "Sergel, 90 g", 1200, 0, "picole", 20, "maximo"])],
      ["Picolés light", ["Iogurte", "Mousse de limão", "Açaí com guaraná"]
        .map((nome) => [`Picolé light ${nome}`, "Sergel, 60 g", 600, 0, "picole", 20, "picole-light"])],
      ["Montado na hora", [
        ["Copo montado", "Até 2 sabores", 1800, 2, "copo", null, "copo"],
        ["Cascão", "Até 2 sabores", 2000, 2, "casquinha", null, "cascao"],
      ]],
      ["Açaí e polpas", [
        ["Copo de açaí", "Açaí PolpaNorte", 1800, 0, "copo", null],
        ["Polpa de fruta", "Pergunte os sabores do dia", 500, 0, "pote", 30],
      ]],
    ];
    const fotos = new Map<string, string>();
    for (const foto of new Set(cardapio.flatMap(([, produtos]) => produtos.flatMap((p) => p[6] ?? [])))) {
      const dados = await readFile(new URL(`fotos/${foto}.jpg`, import.meta.url));
      const [f] = await tx<{ id: string }[]>`insert into imagens (tipo, dados) values ('image/jpeg', ${dados}) returning id`;
      fotos.set(foto, f!.id);
    }
    for (const [c, [categoria, produtos]] of cardapio.entries()) {
      const [cat] = await tx`insert into categorias (nome, posicao) values (${categoria}, ${c}) returning id`;
      await tx`insert into produtos ${tx(
        produtos.map(([nome, descricao, preco, max_sabores, desenho, estoque, foto], posicao) => ({
          categoria_id: cat!.id as number, nome, descricao, preco, max_sabores, desenho, estoque, posicao, imagem_id: (foto && fotos.get(foto)) ?? null,
        })),
      )}`;
    }
    await tx`update configuracao set pausada = true`;
  });
  console.log("Cardápio de exemplo criado, com a loja pausada. Acerte os preços em /painel/cardapio e depois toque em Voltar a receber.");
}
await sql.end();
