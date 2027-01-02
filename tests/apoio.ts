import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import type { NovoPedido } from "@/lib/pedidos";

const SEMPRE = Array.from({ length: 7 }, () => ["00:00", "23:59"]);
/** Dentro do horário de SEMPRE, em qualquer dia em que o teste rode. */
export const AGORA = new Date("2026-06-10T15:00:00-03:00");

export async function montarLoja() {
  await sql`truncate pagamentos_a_mais, pedidos, pedido_itens, produtos, cidades, janelas, clientes, codigos_cliente restart identity cascade`;
  await sql`update configuracao set pausada = false, retirada = true, dias_entrega = '{0,1,2,3,4,5,6}', frete_gratis = null, picoles_minimo = null, picoles_desconto = null, brinde = '', brinde_pedidos = 10, pedido_minimo = 0, horarios = ${sql.json(SEMPRE)}`;
  await sql`insert into produtos ${sql([
    { linha: "picole", nome: "Picolé", preco: 1900, estoque: null },
    { linha: "sorvete", nome: "Pote", preco: 4900, estoque: 3 },
  ])}`;
  await sql`insert into janelas (limite, de, ate) values ('11:15', '12:00', '13:00'), ('17:15', '18:00', '19:00')`;
  await sql`insert into cidades (nome, taxa, posicao) values ('Cosmópolis', 800, 1), ('Holambra', 1500, 2)`;
}

/** O que muda num pedido para ser de entrega em Cosmópolis. */
export const ENTREGA = { tipo: "entrega", cidadeId: 1, endereco: "Rua A, 10", bairro: "Centro", totalVisto: 5700, entregaEscolhida: "2026-06-10T21:00:00.000Z" } as const;
export const PICOLE = 1, POTE = 2;

export const pedido = (mudancas: Partial<NovoPedido> = {}): NovoPedido => ({
  token: randomUUID(), nome: "Ana Lima", telefone: "(11) 91234-5678", tipo: "retirada", cidadeId: null, endereco: "", bairro: "", complemento: "",
  pagamento: "pix", trocoPara: null, observacao: "", totalVisto: 4900,
  itens: [{ produtoId: POTE, quantidade: 1 }], ...mudancas,
});

export const estoque = async (id = POTE) => (await sql`select estoque from produtos where id = ${id}`)[0]!.estoque as number;
