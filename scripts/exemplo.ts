// Cardápio de EXEMPLO para ver o site funcionando. Nomes e preços são inventados.
import { sql } from "../src/lib/db.ts";

const [{ existe } = { existe: false }] = await sql<{ existe: boolean }[]>`select exists(select 1 from produtos) as existe`;
if (existe) {
  console.log("Já existem produtos cadastrados. Nada foi alterado.");
} else {
  await sql.begin(async (tx) => {
    const sabores = [
      ["Pistache", "Pasta de pistache torrado", "#a9b665", null],
      ["Morango", "Morango fresco, sem leite", "#e8546b", null],
      ["Chocolate", "Cacau intenso", "#5b3324", null],
      ["Fior di latte", "Só leite, creme e açúcar", "#fbf6ea", null],
      ["Amarena", "Creme com cereja italiana", "#fbeef0", "#7a1432"],
      ["Limão siciliano", "Refrescante, sem leite", "#f7e46b", null],
      ["Doce de leite", "Doce de leite na panela", "#cf8f4f", null],
      ["Flocos", "Creme com lascas de chocolate", "#faf3e3", "#4a2a1e"],
      ["Manga", "Manga madura, sem leite", "#f6a832", null],
      ["Avelã", "Avelã torrada", "#b58a63", null],
      ["Uva", "Uva roxa, sem leite", "#6d4a86", null],
      ["Coco", "Coco fresco ralado", "#ffffff", null],
    ].map(([nome, descricao, cor, cor_mescla], posicao) => ({ nome: nome!, descricao: descricao!, cor: cor!, cor_mescla: cor_mescla ?? null, posicao }));
    await tx`insert into sabores ${tx(sabores)}`;

    const cardapio: [string, [string, string, number, number, string, number | null][]][] = [
      ["Gelato", [
        ["Copo pequeno", "1 bola, cerca de 90 g", 1400, 1, "copo", null],
        ["Copo médio", "2 bolas, cerca de 150 g", 1900, 2, "copo", null],
        ["Copo grande", "3 bolas, cerca de 220 g", 2500, 3, "copo", null],
        ["Casquinha", "1 bola na casquinha crocante", 1500, 1, "casquinha", null],
      ]],
      ["Para levar", [
        ["Pote 500 ml", "Serve 3 pessoas", 4900, 3, "pote", 20],
        ["Pote 1 litro", "Serve 6 pessoas", 8900, 4, "pote", 15],
        ["Picolé de fruta", "Pergunte os sabores do dia", 900, 0, "picole", 40],
      ]],
      ["Bebidas", [
        ["Milk-shake", "400 ml, com o gelato que você escolher", 2400, 1, "milkshake", null],
        ["Água sem gás", "500 ml", 500, 0, "bebida", 48],
      ]],
    ];
    for (const [c, [categoria, produtos]] of cardapio.entries()) {
      const [cat] = await tx`insert into categorias (nome, posicao) values (${categoria}, ${c}) returning id`;
      await tx`insert into produtos ${tx(
        produtos.map(([nome, descricao, preco, max_sabores, desenho, estoque], posicao) => ({
          categoria_id: cat!.id as number, nome, descricao, preco, max_sabores, desenho, estoque, posicao,
        })),
      )}`;
    }
  });
  console.log("Cardápio de exemplo criado. Troque os nomes e preços em /painel/cardapio.");
}
await sql.end();
