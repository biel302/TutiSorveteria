import { afterAll, beforeEach, describe, expect, test, vi } from "vitest";
import { sql } from "@/lib/db";
import type { PagamentoMP } from "@/lib/mercadopago";
import { buscarPedido, criarPedido, expirarPedidos, mudarStatus, pagamentosAMais, registrarPagamento, type NovoPedido } from "@/lib/pedidos";
import { AGORA, ENTREGA, PICOLE, POTE, estoque, montarLoja, pedido } from "./apoio";

const criar = (p: NovoPedido) => criarPedido(p, { onlineAtivo: true, agora: AGORA });
const pago = (token: string, m: Partial<PagamentoMP> = {}): PagamentoMP => ({ id: 77, status: "approved", external_reference: token, transaction_amount: 49, currency_id: "BRL", ...m });
const vencer = (token: string) => sql`update pedidos set pagar_ate = now() - interval '1 hour' where token = ${token}`;

beforeEach(montarLoja);
afterAll(() => sql.end());

describe("criar pedido", () => {
  test("grava itens e total, e baixa o estoque", async () => {
    const p = pedido({ totalVisto: 13600, itens: [{ produtoId: POTE, quantidade: 2 }, { produtoId: PICOLE, quantidade: 2 }] });
    expect(await criar(p)).toEqual({ token: p.token });
    const salvo = await buscarPedido({ token: p.token });
    expect(salvo).toMatchObject({ status: "novo", total: 13600, telefone: "11912345678" });
    expect(salvo!.itens[1]).toEqual({ produto_id: PICOLE, nome: "Picolé", preco: 1900, quantidade: 2 });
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
    await sql`update produtos set estoque = 0 where id = ${PICOLE}`;
    const r = await criar(pedido({ itens: [{ produtoId: POTE, quantidade: 1 }, { produtoId: PICOLE, quantidade: 1 }] }));
    expect(r.erro).toContain("Picolé acabou");
    expect(await estoque()).toBe(3);
  });

  test.each<[string, Partial<NovoPedido>, string]>([
    ["mais do que tem", { itens: [{ produtoId: POTE, quantidade: 4 }] }, "Só temos 3"],
    ["preço mudou", { totalVisto: 100 }, "O valor mudou"],
    ["telefone sem DDD", { telefone: "91234-5678" }, "DDD"],
    ["entrega sem cidade", { ...ENTREGA, cidadeId: null }, "cidade"],
    ["entrega sem rua", { ...ENTREGA, endereco: "" }, "rua"],
    ["entrega sem número da casa", { ...ENTREGA, endereco: "Rua das Flores" }, "número"],
    ["entrega sem bairro", { ...ENTREGA, bairro: "" }, "bairro"],
    ["taxa de outra cidade", { ...ENTREGA, cidadeId: 2 }, "O valor mudou"],
    ["troco menor que o total", { pagamento: "dinheiro", trocoPara: 2000 }, "troco"],
    ["produto que não existe", { itens: [{ produtoId: 99, quantidade: 1 }] }, "saiu do cardápio"],
    ["quantidade negativa", { itens: [{ produtoId: POTE, quantidade: -1 }] }, ""],
  ])("recusa: %s", async (_, mudancas, mensagem) => {
    const r = await criar(pedido(mudancas));
    expect(r.erro).toContain(mensagem);
    expect(r.erro).toBeTruthy();
    expect(await estoque()).toBe(3);
    expect((await sql`select 1 from pedidos`).length).toBe(0);
  });

  test("com a retirada desligada, só aceita entrega", async () => {
    await sql`update configuracao set retirada = false`;
    expect((await criar(pedido())).erro).toContain("só faz entrega");
    expect(await estoque()).toBe(3);
    const p = pedido({ ...ENTREGA });
    expect(await criar(p)).toEqual({ token: p.token });
  });

  test("entrega guarda o horário combinado, e mudar as saídas depois não mexe nele", async () => {
    const p = pedido({ ...ENTREGA });
    await criar(p);
    await sql`update janelas set de = '20:00', ate = '21:00' where limite = '17:15'`;
    expect(await buscarPedido({ token: p.token })).toMatchObject({ entrega_de: new Date("2026-06-10T18:00:00-03:00"), entrega_ate: new Date("2026-06-10T19:00:00-03:00") });
  });

  test("passou do limite com a tela aberta: avisa o horário novo em vez de trocar calado", async () => {
    const tarde = new Date("2026-06-10T17:16:00-03:00");
    const r = await criarPedido(pedido({ ...ENTREGA }), { onlineAtivo: true, agora: tarde });
    expect(r.erro).toContain("amanhã, entre 12h e 13h");
    expect(await estoque()).toBe(3);
    expect(await criarPedido(pedido({ ...ENTREGA, entregaEscolhida: "2026-06-11T15:00:00.000Z" }), { onlineAtivo: true, agora: tarde })).toHaveProperty("token");
  });

  test("com a loja fechada, aceita entrega e recusa retirada; pausada, recusa tudo", async () => {
    const cedo = new Date("2026-06-10T08:00:00-03:00"), entrega = { ...ENTREGA, entregaEscolhida: "2026-06-10T15:00:00.000Z" };
    await sql`update configuracao set horarios = ${sql.json(Array.from({ length: 7 }, () => ["13:00", "22:00"]))}`;
    expect(await criarPedido(pedido(entrega), { onlineAtivo: true, agora: cedo })).toHaveProperty("token");
    expect((await criarPedido(pedido(), { onlineAtivo: true, agora: cedo })).erro).toContain("Abrimos hoje às 13h");
    await sql`update configuracao set pausada = true`;
    expect((await criarPedido(pedido(entrega), { onlineAtivo: true, agora: cedo })).erro).toContain("pausados");
  });

  test("entrega na segunda, mesmo com a loja fechada nesse dia", async () => {
    await sql`update configuracao set horarios = ${sql.json(Array.from({ length: 7 }, (_, d) => (d === 1 ? null : ["13:00", "22:00"])))}`;
    const p = pedido({ ...ENTREGA, entregaEscolhida: "2026-06-08T15:00:00.000Z" });
    expect(await criarPedido(p, { onlineAtivo: true, agora: new Date("2026-06-08T09:00:00-03:00") })).toEqual({ token: p.token });
  });

  test("cliente escolhe um horário mais tarde; um que não existe é recusado", async () => {
    const p = pedido({ ...ENTREGA, entregaEscolhida: "2026-06-11T21:00:00.000Z" });
    await criar(p);
    expect(await buscarPedido({ token: p.token })).toMatchObject({ entrega_de: new Date("2026-06-11T18:00:00-03:00") });
    expect((await criar(pedido({ ...ENTREGA, entregaEscolhida: "2026-06-11T20:00:00.000Z" }))).erro).toContain("já fechou");
  });

  test("entrega grátis e desconto nos picolés valem no servidor", async () => {
    await sql`update configuracao set frete_gratis = 10000, picoles_minimo = 10, picoles_desconto = 10`;
    const itens = [{ produtoId: PICOLE, quantidade: 10 }];
    expect((await criar(pedido({ ...ENTREGA, itens, totalVisto: 19800 }))).erro).toContain("171,00");
    const p = pedido({ ...ENTREGA, itens, totalVisto: 17100 });
    expect(await criar(p)).toEqual({ token: p.token });
    expect(await buscarPedido({ token: p.token })).toMatchObject({ desconto: 1900, subtotal: 17100, taxa_entrega: 0, total: 17100 });
  });

  test("presente: vai no pedido seguinte ao último que faltava, uma vez só, e volta se esse for cancelado", async () => {
    await sql`update configuracao set brinde = 'Picolé', brinde_pedidos = 2`;
    const fazer = async (m: Partial<NovoPedido> = {}) => { const p = pedido({ itens: [{ produtoId: PICOLE, quantidade: 1 }], totalVisto: 1900, ...m }); await criar(p); return (await buscarPedido({ token: p.token }))!; };
    const entregar = (id: number) => sql`update pedidos set status = 'concluido' where id = ${id}`;
    const um = await fazer(), dois = await fazer();
    expect([um.brinde, dois.brinde]).toEqual(["", ""]);
    await entregar(um.id);
    expect((await fazer()).brinde).toBe(""); // o segundo ainda não foi entregue
    await entregar(dois.id);
    expect((await fazer({ telefone: "11988887777" })).brinde).toBe("");
    const premiado = await fazer();
    expect(premiado.brinde).toBe("Picolé");
    expect((await fazer()).brinde).toBe("");
    await mudarStatus(premiado.id, "novo", "cancelado");
    expect((await sql`select brinde from pedidos where telefone = '11912345678'`).length).toBe(5);
    await sql`update pedidos set criado_em = now() - interval '2 hours'`; // limite de pedidos por hora
    expect((await fazer()).brinde).toBe("Picolé");
  });

  test("o banco não aceita saída fora de ordem", async () => {
    await expect(sql`insert into janelas (limite, de, ate) values ('16:00', '15:00', '17:00')`.execute()).rejects.toThrow("janela_em_ordem");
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
    const r = await criar(pedido({ itens: Array.from({ length: 4 }, () => ({ produtoId: POTE, quantidade: 30 })) }));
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
    await criar(pedido({ totalVisto: 9800, itens: [{ produtoId: POTE, quantidade: 2 }] }));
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
