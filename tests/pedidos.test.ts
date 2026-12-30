import { afterAll, beforeEach, describe, expect, test, vi } from "vitest";
import { sql } from "@/lib/db";
import type { PagamentoMP } from "@/lib/mercadopago";
import { buscarPedido, criarPedido, expirarPedidos, mudarStatus, pagamentosAMais, registrarPagamento, type NovoPedido } from "@/lib/pedidos";
import { AGORA, COPO, ENTREGA, MORANGO, PISTACHE, POTE, UVA, estoque, montarLoja, pedido } from "./apoio";

const criar = (p: NovoPedido) => criarPedido(p, { onlineAtivo: true, agora: AGORA });
const pago = (token: string, m: Partial<PagamentoMP> = {}): PagamentoMP => ({ id: 77, status: "approved", external_reference: token, transaction_amount: 49, currency_id: "BRL", ...m });
const vencer = (token: string) => sql`update pedidos set pagar_ate = now() - interval '1 hour' where token = ${token}`;

beforeEach(montarLoja);
afterAll(() => sql.end());

describe("criar pedido", () => {
  test("grava itens, sabores e total, e baixa o estoque", async () => {
    const p = pedido({ totalVisto: 13600, itens: [{ produtoId: POTE, quantidade: 2, sabores: [] }, { produtoId: COPO, quantidade: 2, sabores: [PISTACHE, MORANGO] }] });
    expect(await criar(p)).toEqual({ token: p.token });
    const salvo = await buscarPedido({ token: p.token });
    expect(salvo).toMatchObject({ status: "novo", total: 13600, telefone: "11912345678" });
    expect(salvo!.itens[1]).toEqual({ nome: "Copo", preco: 1900, quantidade: 2, sabores: ["Pistache", "Morango"] });
    expect(await estoque()).toBe(1);
  });

  test("reenviar o mesmo token não duplica, nem ao mesmo tempo", async () => {
    const p = pedido();
    await Promise.all([criar(p), criar(p), criar(p)]);
    expect((await sql`select 1 from pedidos`).length).toBe(1);
    expect(await estoque()).toBe(2);
  });

  test("dois clientes não levam a mesma última unidade", async () => {
    await sql`update produtos set estoque = 1 where id = ${POTE}`;
    const r = await Promise.all([criar(pedido()), criar(pedido({ telefone: "11988887777" }))]);
    expect(r.filter((x) => x.erro === undefined)).toHaveLength(1);
    expect(await estoque()).toBe(0);
  });

  test("recusa desfaz a baixa de estoque dos outros itens", async () => {
    const r = await criar(pedido({ itens: [{ produtoId: POTE, quantidade: 1, sabores: [] }, { produtoId: COPO, quantidade: 1, sabores: [UVA] }] }));
    expect(r.erro).toContain("Uva acabou");
    expect(await estoque()).toBe(3);
  });

  test.each<[string, Partial<NovoPedido>, string]>([
    ["mais do que tem", { itens: [{ produtoId: POTE, quantidade: 4, sabores: [] }] }, "Só temos 3"],
    ["sabor faltando", { itens: [{ produtoId: COPO, quantidade: 1, sabores: [] }] }, "Escolha os sabores"],
    ["sabor onde não pode", { itens: [{ produtoId: POTE, quantidade: 1, sabores: [PISTACHE] }] }, "Escolha os sabores"],
    ["preço mudou", { totalVisto: 100 }, "O valor mudou"],
    ["telefone sem DDD", { telefone: "91234-5678" }, "DDD"],
    ["entrega sem cidade", { ...ENTREGA, cidadeId: null }, "cidade"],
    ["entrega sem rua", { ...ENTREGA, endereco: "" }, "rua"],
    ["entrega sem número da casa", { ...ENTREGA, endereco: "Rua das Flores" }, "número"],
    ["entrega sem bairro", { ...ENTREGA, bairro: "" }, "bairro"],
    ["taxa de outra cidade", { ...ENTREGA, cidadeId: 2 }, "O valor mudou"],
    ["troco menor que o total", { pagamento: "dinheiro", trocoPara: 2000 }, "troco"],
    ["produto que não existe", { itens: [{ produtoId: 99, quantidade: 1, sabores: [] }] }, "saiu do cardápio"],
    ["quantidade negativa", { itens: [{ produtoId: POTE, quantidade: -1, sabores: [] }] }, ""],
  ])("recusa: %s", async (_, mudancas, mensagem) => {
    const r = await criar(pedido(mudancas));
    expect(r.erro).toContain(mensagem);
    expect(r.erro).toBeTruthy();
    expect(await estoque()).toBe(3);
    expect((await sql`select 1 from pedidos`).length).toBe(0);
  });

  test("entrega soma a taxa da cidade e respeita o mínimo", async () => {
    const p = pedido({ ...ENTREGA });
    expect(await criar(p)).toEqual({ token: p.token });
    expect(await buscarPedido({ token: p.token })).toMatchObject({ taxa_entrega: 800, total: 5700, cidade: "Cosmópolis", bairro: "Centro" });
    await sql`update configuracao set pedido_minimo = 6000`;
    expect((await criar(pedido({ ...ENTREGA }))).erro).toContain("mínimo");
  });

  test("não recebe pedido com a loja pausada nem pagamento online desligado", async () => {
    expect((await criarPedido(pedido({ pagamento: "online" }), { onlineAtivo: false, agora: AGORA })).erro).toContain("não está disponível");
    await sql`update configuracao set pausada = true`;
    expect((await criar(pedido())).erro).toContain("não está recebendo");
  });

  test("limita pedidos seguidos do mesmo telefone", async () => {
    await sql`update produtos set estoque = 50 where id = ${POTE}`;
    const r = await Promise.all(Array.from({ length: 9 }, () => criar(pedido())));
    expect(r.filter((x) => x.erro === undefined)).toHaveLength(6);
  });

  test("repetir linhas do mesmo produto não fura o limite de quantidade", async () => {
    await sql`update produtos set estoque = 1000 where id = ${POTE}`;
    const r = await criar(pedido({ itens: Array.from({ length: 4 }, () => ({ produtoId: POTE, quantidade: 30, sabores: [] })) }));
    expect(r.erro).toContain("Pelo site vão até 30");
    expect(await estoque()).toBe(1000);
  });
});

describe("mudar etapa", () => {
  test("segue a ordem e só a primeira de duas pessoas consegue", async () => {
    await criar(pedido());
    const r = await Promise.all([mudarStatus(1, "novo", "preparando"), mudarStatus(1, "novo", "preparando")]);
    expect(r.sort()).toEqual([false, true]);
    expect(await mudarStatus(1, "preparando", "concluido")).toBe(false);
    expect(await mudarStatus(1, "preparando", "novo")).toBe(true);
  });

  test("cancelar devolve o estoque uma única vez", async () => {
    await criar(pedido({ totalVisto: 9800, itens: [{ produtoId: POTE, quantidade: 2, sabores: [] }] }));
    expect(await estoque()).toBe(1);
    await Promise.all([mudarStatus(1, "novo", "cancelado"), mudarStatus(1, "novo", "cancelado")]);
    expect(await estoque()).toBe(3);
  });
});

describe("pagamento pelo site", () => {
  const online = async () => {
    const p = pedido({ pagamento: "online" });
    await criar(p);
    return p.token;
  };
  const ver = (token: string) => buscarPedido({ token });

  test("só vira pedido novo depois de pago, e aviso repetido não muda nada", async () => {
    const t = await online();
    expect(await ver(t)).toMatchObject({ status: "aguardando_pagamento", situacao_pagamento: "pendente" });
    await registrarPagamento(pago(t));
    expect(await ver(t)).toMatchObject({ status: "novo", situacao_pagamento: "pago" });
    await mudarStatus(1, "novo", "preparando");
    await registrarPagamento(pago(t));
    expect(await ver(t)).toMatchObject({ status: "preparando", situacao_pagamento: "pago" });
  });

  test.each<[string, Partial<PagamentoMP>]>([
    ["valor menor", { transaction_amount: 1 }], ["outra moeda", { currency_id: "ARS" }],
    ["ainda pendente", { status: "pending" }], ["recusado", { status: "rejected" }],
  ])("não libera com %s", async (_, m) => {
    const t = await online();
    await registrarPagamento(pago(t, m));
    expect(await ver(t)).toMatchObject({ status: "aguardando_pagamento", situacao_pagamento: "pendente" });
  });

  test("vencido e não pago é cancelado e devolve o estoque", async () => {
    const t = await online();
    await expirarPedidos(async () => []);
    expect((await ver(t))!.status).toBe("aguardando_pagamento");
    await vencer(t);
    await expirarPedidos(async () => []);
    expect((await ver(t))!.status).toBe("cancelado");
    expect(await estoque()).toBe(3);
  });

  test("vencido, mas pago sem aviso, é recuperado", async () => {
    const t = await online();
    await vencer(t);
    await expirarPedidos(async () => [pago(t)]);
    expect(await ver(t)).toMatchObject({ status: "novo", situacao_pagamento: "pago" });
  });

  test("Mercado Pago fora do ar não cancela nada", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const t = await online();
    await vencer(t);
    await expirarPedidos(async () => { throw new Error("fora do ar"); });
    expect((await ver(t))!.status).toBe("aguardando_pagamento");
  });

  test("pago depois de cancelado fica marcado para devolver; estorno encerra", async () => {
    const t = await online();
    await mudarStatus(1, "aguardando_pagamento", "cancelado");
    await registrarPagamento(pago(t));
    expect(await ver(t)).toMatchObject({ status: "cancelado", situacao_pagamento: "pago" });
    await registrarPagamento(pago(t, { status: "refunded" }));
    expect((await ver(t))!.situacao_pagamento).toBe("devolvido");
  });

  test("segundo pagamento do mesmo pedido aparece para devolver, uma vez só", async () => {
    const t = await online();
    await registrarPagamento(pago(t));
    await registrarPagamento(pago(t));
    expect(await pagamentosAMais()).toHaveLength(0);
    await registrarPagamento(pago(t, { id: 88 }));
    await registrarPagamento(pago(t, { id: 88 }));
    expect(await pagamentosAMais()).toMatchObject([{ mp_id: "88", pedido_id: 1, valor: 4900 }]);
    await registrarPagamento(pago(t, { id: 88, status: "refunded" }));
    expect(await pagamentosAMais()).toHaveLength(0);
    expect((await ver(t))!.situacao_pagamento).toBe("pago");
  });

  test("com Pix gerado, espera a validade dele antes de cancelar", async () => {
    const t = await online();
    const gerado = async () => [pago(t, { status: "pending" })];
    await sql`update pedidos set pagar_ate = now() - interval '10 minutes' where token = ${t}`;
    await expirarPedidos(gerado);
    expect((await ver(t))!.status).toBe("aguardando_pagamento");
    await vencer(t);
    await expirarPedidos(gerado);
    expect((await ver(t))!.status).toBe("cancelado");
  });

  test("ignora referência que não é nossa", async () => {
    await expect(registrarPagamento(pago("outra-coisa"))).resolves.toBeUndefined();
  });
});
