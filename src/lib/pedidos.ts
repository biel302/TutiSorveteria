import { z } from "zod";
import { sql, type Sql } from "./db.ts";
import { faltaNoEndereco } from "./endereco.ts";
import { proximasEntregas, quandoChega } from "./janelas.ts";
import { lerLoja, situacaoLoja } from "./loja.ts";
import { fazerConta } from "./promocoes.ts";
import type { Linha } from "./linhas.ts";
import { reais } from "./dinheiro.ts";
import { lerTelefone } from "./telefone.ts";
import { MAXIMO_POR_ITEM } from "./sacola-tipos.ts";
import { emAnalise, MINUTOS_PIX, type PagamentoMP } from "./mercadopago.ts";
import type { Pedido, Status, Tipo } from "./pedido-tipos.ts";

z.config(z.locales.pt());

/** Minutos para o cliente começar a pagar pelo site. O estoque fica reservado enquanto isso. */
export const MINUTOS_PARA_PAGAR = 20;
const FOLGA_MINUTOS = 5;
const MAXIMO_POR_PEDIDO = 60;
const PEDIDOS_POR_HORA = 6;

/** Problema que o cliente pode resolver; a mensagem vai para a tela. */
class Recusa extends Error {}

export const NovoPedido = z.object({
  token: z.uuid(),
  nome: z.string().trim().min(2, "Escreva seu nome.").max(80),
  telefone: z.string().transform((t, ctx) => {
    const n = lerTelefone(t);
    if (!n) ctx.addIssue({ code: "custom", message: "Escreva o telefone com DDD. Exemplo: (19) 91234-5678." });
    return n ?? "";
  }),
  tipo: z.enum(["retirada", "entrega"]),
  cidadeId: z.number().int().nullable(),
  endereco: z.string().trim().max(200),
  bairro: z.string().trim().max(80),
  complemento: z.string().trim().max(120),
  pagamento: z.enum(["online", "dinheiro", "cartao", "pix"]),
  trocoPara: z.number().int().positive().max(1_000_000).nullable(),
  observacao: z.string().trim().max(300),
  totalVisto: z.number().int(),
  /** O começo do horário de entrega que o cliente escolheu. */
  entregaEscolhida: z.string().nullish(),
  itens: z
    .array(z.object({
      produtoId: z.number().int(),
      quantidade: z.number().int().min(1).max(MAXIMO_POR_ITEM),
    }))
    .min(1, "Sua sacola está vazia.")
    .max(40),
});
export type NovoPedido = z.input<typeof NovoPedido>;

export type ResultadoPedido = { token: string; erro?: undefined } | { erro: string };

/**
 * Registra o pedido e baixa o estoque, tudo ou nada.
 * Repetir a chamada com o mesmo token devolve o pedido já criado.
 */
export async function criarPedido(entrada: NovoPedido, opcoes: { onlineAtivo: boolean; agora?: Date; clienteId?: number }): Promise<ResultadoPedido> {
  const lido = NovoPedido.safeParse(entrada);
  if (!lido.success) return { erro: lido.error.issues[0]!.message };
  const p = lido.data;
  const loja = await lerLoja();

  try {
    await sql.begin(async (tx) => {
      // Trava por token: dois cliques seguidos não criam dois pedidos.
      await tx`select pg_advisory_xact_lock(hashtextextended(${p.token}, 0))`;
      if ((await tx`select 1 from pedidos where token = ${p.token}`).length) return;

      const situacao = situacaoLoja(loja, opcoes.agora);
      const saidas = p.tipo === "entrega" && !loja.pausada ? proximasEntregas(loja, opcoes.agora) : [];
      const entrega = saidas.find((s) => s.de.toISOString() === p.entregaEscolhida);
      if (!situacao.aberta && !saidas.length) throw new Recusa(`A loja não está recebendo pedidos agora. ${situacao.texto}.`);
      if (p.tipo === "retirada" && !loja.retirada) throw new Recusa("Agora o site só faz entrega. Atualize a página e escreva o endereço.");
      if (p.pagamento === "online" && !opcoes.onlineAtivo) throw new Recusa("O pagamento pelo site não está disponível. Escolha outra forma de pagar.");

      await tx`select pg_advisory_xact_lock(hashtextextended(${p.telefone}, 1))`;
      const [{ n } = { n: 0 }] = await tx<{ n: number }[]>`
        select count(*)::int as n from pedidos where telefone = ${p.telefone} and criado_em > now() - interval '1 hour'`;
      if (n >= PEDIDOS_POR_HORA) throw new Recusa("Já recebemos vários pedidos deste telefone. Fale com a loja para pedir mais.");

      if (saidas.length && !entrega) throw new Recusa(`O horário escolhido já fechou. Agora a entrega mais cedo é ${quandoChega(saidas[0]!, opcoes.agora)}. Confira e envie de novo.`);

      const itens = await reservar(tx, p.itens);

      let cidade: { nome: string; taxa: number } | undefined;
      if (p.tipo === "entrega") {
        [cidade] = await tx<{ nome: string; taxa: number }[]>`select nome, taxa from cidades where id = ${p.cidadeId}`;
        if (!cidade) throw new Recusa("Escolha a cidade da entrega.");
        const falta = faltaNoEndereco(p.endereco);
        if (falta) throw new Recusa(falta);
        if (p.bairro.length < 2) throw new Recusa("Escreva o bairro da entrega.");
        if (fazerConta(itens, 0, loja).bruto < loja.pedido_minimo) throw new Recusa(`O pedido mínimo para entrega é ${reais(loja.pedido_minimo)}.`);
      }
      const { subtotal, desconto, taxa } = fazerConta(itens, cidade?.taxa ?? 0, loja);
      const total = subtotal + taxa;
      if (total !== p.totalVisto) throw new Recusa(`O valor mudou para ${reais(total)}. Confira a sacola e envie de novo.`);
      const troco = p.pagamento === "dinheiro" ? p.trocoPara : null;
      if (troco !== null && troco < total) throw new Recusa(`O troco precisa ser para um valor maior que ${reais(total)}.`);

      const online = p.pagamento === "online";
      const [pedido] = await tx`
        insert into pedidos ${tx({
          token: p.token,
          cliente_id: opcoes.clienteId ?? null,
          nome: p.nome,
          telefone: p.telefone,
          tipo: p.tipo,
          cidade: cidade?.nome ?? null,
          endereco: cidade ? p.endereco : null,
          bairro: cidade ? p.bairro : "",
          complemento: cidade ? p.complemento : "",
          observacao: p.observacao,
          entrega_de: entrega?.de ?? null,
          entrega_ate: entrega?.ate ?? null,
          subtotal,
          desconto,
          brinde: loja.brinde && (await contarParaBrinde(tx, p.telefone)) >= loja.brinde_pedidos ? loja.brinde : "",
          taxa_entrega: taxa,
          pagamento: p.pagamento,
          troco_para: troco,
          status: online ? "aguardando_pagamento" : "novo",
          pagar_ate: online ? new Date(Date.now() + MINUTOS_PARA_PAGAR * 60_000) : null,
        })} returning id`;
      await tx`insert into pedido_itens ${tx(itens.map(({ produto_id, nome, preco, quantidade }) => ({ produto_id, nome, preco, quantidade, pedido_id: pedido!.id as number })))}`;
    });
    return { token: p.token };
  } catch (e) {
    if (e instanceof Recusa) return { erro: e.message };
    throw e;
  }
}

/** Pedidos entregues a este telefone desde o último brinde. Só conta o que foi entregue: cancelar não rende prêmio. */
async function contarParaBrinde(tx: Sql, telefone: string): Promise<number> {
  const [l] = await tx<{ n: number }[]>`
    select count(*)::int as n from pedidos where telefone = ${telefone} and status = 'concluido'
      and id >= coalesce((select max(id) from pedidos where telefone = ${telefone} and brinde <> '' and status <> 'cancelado'), 0)`;
  return l!.n;
}
export const pedidosParaBrinde = (telefone: string) => contarParaBrinde(sql, telefone);

async function reservar(tx: Sql, itens: z.output<typeof NovoPedido>["itens"]) {
  const quantidades = new Map<number, number>();
  for (const i of itens) quantidades.set(i.produtoId, (quantidades.get(i.produtoId) ?? 0) + i.quantidade);

  const unidades = [...quantidades.values()];
  if (Math.max(...unidades) > MAXIMO_POR_ITEM || unidades.reduce((a, b) => a + b) > MAXIMO_POR_PEDIDO)
    throw new Recusa(`Pelo site vão até ${MAXIMO_POR_ITEM} de cada produto e ${MAXIMO_POR_PEDIDO} no total. Para pedidos maiores, fale com a loja.`);

  // Ordem fixa de travamento: dois pedidos simultâneos não se bloqueiam mutuamente.
  const produtos = new Map<number, { nome: string; preco: number; linha: Linha }>();
  for (const [id, qtd] of [...quantidades].sort((a, b) => a[0] - b[0])) {
    const [produto] = await tx<{ nome: string; preco: number; linha: Linha }[]>`
      update produtos set estoque = estoque - ${qtd}
      where id = ${id} and ativo and (estoque is null or estoque >= ${qtd})
      returning nome, preco, linha`;
    if (!produto) {
      const [atual] = await tx<{ nome: string; ativo: boolean; estoque: number | null }[]>`select nome, ativo, estoque from produtos where id = ${id}`;
      if (!atual?.ativo) throw new Recusa("Um produto da sacola saiu do cardápio. Retire-o para continuar.");
      throw new Recusa(atual.estoque ? `Só temos ${atual.estoque} de ${atual.nome}. Diminua a quantidade.` : `${atual.nome} acabou. Retire da sacola para continuar.`);
    }
    produtos.set(id, produto);
  }

  return itens.map((i) => ({ ...produtos.get(i.produtoId)!, produto_id: i.produtoId, quantidade: i.quantidade }));
}

const MUDANCAS: Record<Tipo, Record<Status, readonly Status[]>> = {
  retirada: {
    aguardando_pagamento: ["cancelado"],
    novo: ["preparando", "cancelado"],
    preparando: ["pronto", "novo", "cancelado"],
    pronto: ["concluido", "preparando", "cancelado"],
    a_caminho: [],
    concluido: ["pronto"],
    cancelado: [],
  },
  entrega: {
    aguardando_pagamento: ["cancelado"],
    novo: ["preparando", "cancelado"],
    preparando: ["pronto", "novo", "cancelado"],
    pronto: ["preparando", "cancelado"], // para a rua, só por sairParaEntrega
    a_caminho: ["concluido", "pronto", "cancelado"],
    concluido: ["a_caminho"],
    cancelado: [],
  },
};

/** Devolve false se a mudança não é permitida ou se alguém já mudou o pedido antes. */
export async function mudarStatus(id: number, de: Status, para: Status): Promise<boolean> {
  const tipos = (["retirada", "entrega"] as const).filter((t) => MUDANCAS[t][de].includes(para));
  if (!tipos.length) return false;
  return sql.begin(async (tx) => {
    const feito = await tx`update pedidos set status = ${para} where id = ${id} and status = ${de} and tipo in ${tx(tipos)} returning id`;
    if (!feito.length) return false;
    if (para === "cancelado") await devolverEstoque(tx, id);
    return true;
  });
}

/** Põe os pedidos na rua, na ordem recebida. Tudo ou nada: false se algum deles já não estava pronto. */
export async function sairParaEntrega(idsEmOrdem: number[]): Promise<boolean> {
  if (!idsEmOrdem.length) return false;
  return sql.begin(async (tx) => {
    const feitos = await tx`
      update pedidos set status = 'a_caminho', saiu_em = now(), parada = array_position(${idsEmOrdem}::int[], id)
      where id in ${tx(idsEmOrdem)} and status = 'pronto' and tipo = 'entrega' and situacao_pagamento <> 'devolvido' returning id`;
    if (feitos.length !== idsEmOrdem.length) throw new Desfazer();
    return true;
  }).catch((e) => { if (e instanceof Desfazer) return false; throw e; });
}
class Desfazer extends Error {}

/** Desfaz uma saída inteira. Se alguma parada já mudou de etapa, não mexe em nenhuma. */
export async function voltarSaida(ids: number[]): Promise<boolean> {
  if (!ids.length) return false;
  return sql.begin(async (tx) => {
    const feitos = await tx`update pedidos set status = 'pronto' where id in ${tx(ids)} and status = 'a_caminho' returning id`;
    if (feitos.length !== ids.length) throw new Desfazer();
    return true;
  }).catch((e) => { if (e instanceof Desfazer) return false; throw e; });
}

/** Troca a parada com a vizinha da mesma saída. */
export async function moverParada(id: number, sentido: "antes" | "depois"): Promise<{ nome: string; lugar: number } | null> {
  return sql.begin(async (tx) => {
    // A hora da saída é comparada no banco: a data do JavaScript perde os microssegundos.
    const paradas = await tx<{ id: number; nome: string; parada: number }[]>`
      select id, nome, parada from pedidos where status = 'a_caminho' and saiu_em = (select saiu_em from pedidos where id = ${id}) order by parada for update`;
    const i = paradas.findIndex((p) => p.id === id);
    const novo = sentido === "antes" ? i - 1 : i + 1;
    const vizinha = paradas[novo];
    if (i < 0 || !vizinha) return null;
    await tx`update pedidos set parada = ${vizinha.parada} where id = ${id}`;
    await tx`update pedidos set parada = ${paradas[i]!.parada} where id = ${vizinha.id}`;
    return { nome: paradas[i]!.nome, lugar: novo + 1 };
  });
}

const devolverEstoque = (tx: Sql, pedidoId: number) => tx`
  update produtos p set estoque = estoque + i.qtd
  from (select produto_id, sum(quantidade)::int as qtd from pedido_itens where pedido_id = ${pedidoId} group by produto_id) i
  where p.id = i.produto_id and p.estoque is not null`;

/** Aplica o que o Mercado Pago informou. Pode ser chamada várias vezes com o mesmo pagamento. */
export async function registrarPagamento(pg: PagamentoMP): Promise<void> {
  if (!z.uuid().safeParse(pg.external_reference).success) return;
  const mpId = String(pg.id);
  if (pg.status === "approved") {
    // Pedido já cancelado continua cancelado, mas fica "pago": o painel avisa para devolver.
    const feito = await sql`
      update pedidos set situacao_pagamento = 'pago', mp_pagamento_id = ${mpId},
        status = case when status = 'aguardando_pagamento' then 'novo' else status end
      where token = ${pg.external_reference} and pagamento = 'online' and situacao_pagamento = 'pendente'
        and ${pg.currency_id} = 'BRL' and total <= ${Math.round(pg.transaction_amount * 100)}::int
      returning id`;
    if (!feito.length) {
      // Pagou duas vezes ou com valor errado: o painel mostra para a loja devolver.
      await sql`
        insert into pagamentos_a_mais (mp_id, pedido_id, valor)
        select ${mpId}, id, ${Math.round(pg.transaction_amount * 100)} from pedidos
        where token = ${pg.external_reference} and mp_pagamento_id is distinct from ${mpId}
        on conflict do nothing`;
    }
  } else if (pg.status === "refunded" || pg.status === "charged_back") {
    await sql`update pedidos set situacao_pagamento = 'devolvido' where token = ${pg.external_reference} and mp_pagamento_id = ${mpId}`;
    await sql`update pagamentos_a_mais set devolvido = true where mp_id = ${mpId}`;
  }
}

/**
 * Cancela pedidos do site que não foram pagos a tempo e devolve o estoque.
 * Antes confere com o Mercado Pago; se ele não responder, tenta na próxima vez.
 * Com pagamento em andamento (Pix gerado, cartão em análise), espera o Pix perder a validade.
 */
export async function expirarPedidos(buscarPagamentos: (token: string) => Promise<PagamentoMP[]>): Promise<void> {
  const vencidos = await sql<{ id: number; token: string; ultima: boolean }[]>`
    select id, token, pagar_ate < now() - make_interval(mins => ${FOLGA_MINUTOS + MINUTOS_PIX}) as ultima from pedidos
    where status = 'aguardando_pagamento' and pagar_ate < now() - make_interval(mins => ${FOLGA_MINUTOS})
    order by pagar_ate limit 10`;
  for (const { id, token, ultima } of vencidos) {
    try {
      const pagamentos = await buscarPagamentos(token);
      for (const pg of pagamentos) await registrarPagamento(pg);
      if (ultima || !pagamentos.some(emAnalise)) await mudarStatus(id, "aguardando_pagamento", "cancelado");
    } catch (e) {
      console.error("Não foi possível conferir o pagamento do pedido", id, e);
      return; // fora do ar: não adianta esperar pelos outros
    }
  }
}

const CAMPOS = sql`
  p.id, p.token, p.criado_em, p.nome, p.telefone, p.tipo, p.cidade, p.endereco, p.bairro, p.complemento, p.observacao, p.subtotal, p.desconto, p.brinde, p.taxa_entrega,
  p.total, p.pagamento, p.troco_para, p.situacao_pagamento, p.status, p.entrega_de, p.entrega_ate, p.saiu_em, p.parada,
  (select json_agg(json_build_object('produto_id', i.produto_id, 'nome', i.nome, 'preco', i.preco, 'quantidade', i.quantidade) order by i.id)
   from pedido_itens i where i.pedido_id = p.id) as itens`;

export async function buscarPedido(chave: { token: string } | { id: number }): Promise<Pedido | null> {
  if ("token" in chave && !z.uuid().safeParse(chave.token).success) return null;
  const [p] = await sql<Pedido[]>`select ${CAMPOS} from pedidos p where ${"token" in chave ? sql`token = ${chave.token}` : sql`id = ${chave.id}`}`;
  return p ?? null;
}

/** O que a equipe precisa ver agora: primeiro o que sai antes, depois o mais antigo. */
export const pedidosEmAndamento = () => sql<Pedido[]>`
  select ${CAMPOS} from pedidos p where status in ('novo', 'preparando', 'pronto', 'a_caminho') order by entrega_de nulls first, criado_em`;

export const pedidosParaDevolver = () => sql<Pedido[]>`
  select ${CAMPOS} from pedidos p where status = 'cancelado' and situacao_pagamento = 'pago' order by criado_em`;

export const pagamentosAMais = () => sql<{ mp_id: string; pedido_id: number; valor: number; nome: string }[]>`
  select mp_id, pedido_id, valor, p.nome from pagamentos_a_mais join pedidos p on p.id = pedido_id where not devolvido order by pedido_id`;

/** Números que aparecem no menu do painel. */
export async function contarNovos(): Promise<number> {
  const [l] = await sql<{ novos: number }[]>`select count(*)::int as novos from pedidos where status = 'novo'`;
  return l!.novos;
}

/** `saida` é igual para os pedidos que foram juntos; null enquanto espera o entregador. */
export type Entrega = Pedido & { saida: string | null };

/** Entregas prontas para sair e as que já estão na rua, na ordem das paradas. */
/** Prontas primeiro; depois cada saída, da mais nova para a mais antiga, para ninguém abrir a rota do outro. */
export const entregasEmAndamento = () => sql<Entrega[]>`
  select ${CAMPOS}, (extract(epoch from p.saiu_em) * 1000000)::bigint::text as saida from pedidos p
  where tipo = 'entrega' and status in ('pronto', 'a_caminho') order by p.saiu_em desc nulls first, p.parada, p.entrega_de nulls first, p.criado_em`;

export const pedidosAnteriores = () => sql<Pedido[]>`
  select ${CAMPOS} from pedidos p where status in ('concluido', 'cancelado') order by criado_em desc limit 60`;

/** Até quando o pedido pode ser pago; null se o prazo já passou. */
export async function prazoParaPagar(token: string): Promise<Date | null> {
  const [p] = await sql<{ pagar_ate: Date }[]>`select pagar_ate from pedidos where token = ${token} and pagar_ate > now()`;
  return p?.pagar_ate ?? null;
}
