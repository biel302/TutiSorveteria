import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import type { NovoPedido } from "@/lib/pedidos";

const SEMPRE = Array.from({ length: 7 }, () => ["00:00", "23:59"]);
/** Dentro do horário de SEMPRE, em qualquer dia em que o teste rode. */
export const AGORA = new Date("2026-06-10T15:00:00-03:00");

export async function montarLoja() {
  await sql`truncate pagamentos_a_mais, pedidos, pedido_itens, produtos, sabores, categorias, cidades restart identity cascade`;
  await sql`update configuracao set pausada = false, pedido_minimo = 0, horarios = ${sql.json(SEMPRE)}`;
  await sql`insert into categorias (nome) values ('Gelato')`;
  await sql`insert into produtos ${sql([
    { categoria_id: 1, nome: "Copo", preco: 1900, max_sabores: 2, estoque: null },
    { categoria_id: 1, nome: "Pote", preco: 4900, max_sabores: 0, estoque: 3 },
  ])}`;
  await sql`insert into sabores ${sql([
    { nome: "Pistache", cor: "#a9b665", disponivel: true },
    { nome: "Morango", cor: "#e8546b", disponivel: true },
    { nome: "Uva", cor: "#6d4a86", disponivel: false },
  ])}`;
  await sql`insert into cidades (nome, taxa, posicao) values ('Cosmópolis', 800, 1), ('Holambra', 1500, 2)`;
}

/** O que muda num pedido para ser de entrega em Cosmópolis. */
export const ENTREGA = { tipo: "entrega", cidadeId: 1, endereco: "Rua A, 10", bairro: "Centro", totalVisto: 5700 } as const;
export const COPO = 1, POTE = 2, PISTACHE = 1, MORANGO = 2, UVA = 3;

export const pedido = (mudancas: Partial<NovoPedido> = {}): NovoPedido => ({
  token: randomUUID(), nome: "Ana Lima", telefone: "(11) 91234-5678", tipo: "retirada", cidadeId: null, endereco: "", bairro: "", complemento: "",
  pagamento: "pix", trocoPara: null, observacao: "", totalVisto: 4900,
  itens: [{ produtoId: POTE, quantidade: 1, sabores: [] }], ...mudancas,
});

export const estoque = async (id = POTE) => (await sql`select estoque from produtos where id = ${id}`)[0]!.estoque as number;
