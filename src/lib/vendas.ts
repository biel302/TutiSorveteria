import { sql } from "./db.ts";
import { FUSO } from "./loja.ts";

export type Dia = { dia: string; pedidos: number; total: number };

// Conta tudo que a loja aceitou: exclui cancelados e pedidos do site ainda não pagos.
const VALEM = sql`status not in ('cancelado', 'aguardando_pagamento')`;

/** Um registro por dia, do mais recente para o mais antigo, incluindo dias sem venda. */
export const vendasPorDia = (dias: number) => sql<Dia[]>`
  select to_char(d, 'YYYY-MM-DD') as dia, count(p.id)::int as pedidos, coalesce(sum(p.total), 0)::int as total
  from generate_series((now() at time zone ${FUSO})::date - ${dias - 1}::int, (now() at time zone ${FUSO})::date, '1 day') d
  left join pedidos p on (p.criado_em at time zone ${FUSO})::date = d::date and ${VALEM}
  group by d order by d desc`;

/** Ganham o selo "Mais pedido". Com poucas vendas, ninguém: três picolés não fazem um campeão. */
export const campeoes = async (): Promise<number[]> => (await sql<{ id: number }[]>`
  select i.produto_id as id from pedido_itens i join pedidos p on p.id = i.pedido_id
  where ${VALEM} and p.criado_em > now() - interval '60 days' and i.produto_id is not null
  group by 1 having sum(i.quantidade) >= 10 order by sum(i.quantidade) desc, 1 limit 3`).map((l) => l.id);

export const maisVendidos = (dias: number) => sql<{ nome: string; quantidade: number }[]>`
  select i.nome, sum(i.quantidade)::int as quantidade from pedido_itens i join pedidos p on p.id = i.pedido_id
  where ${VALEM} and p.criado_em > now() - make_interval(days => ${dias}) group by i.nome order by 2 desc, 1 limit 8`;
