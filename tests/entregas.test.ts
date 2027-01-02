import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { sql } from "@/lib/db";
import { nomeCurto } from "@/lib/nome-curto";
import { criarPedido, entregasEmAndamento, moverParada, mudarStatus, sairParaEntrega, voltarSaida } from "@/lib/pedidos";
import { enderecoNoMapa, linkRota, melhorOrdem } from "@/lib/rota";
import { formatarDigitando } from "@/lib/telefone";
import { AGORA, ENTREGA, montarLoja, pedido } from "./apoio";

const LOJA = "Rua Campinas, 1596, Cosmópolis, SP";
const CIDADES = ["Cosmópolis", "Artur Nogueira", "Holambra"];
const parada = (id: number, cidade: string, bairro = "Centro", endereco = `Rua A, ${id}`) => ({ id, cidade, bairro, endereco });
const ids = (l: { id: number }[]) => l.map((p) => p.id);

beforeEach(montarLoja);
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
afterAll(() => sql.end());

/** Cria entregas já prontas e devolve os números dos pedidos. */
async function prontas(quantas: number) {
  await sql`update produtos set estoque = null`;
  for (let i = 0; i < quantas; i++) expect((await criarPedido(pedido({ ...ENTREGA, telefone: `1191234567${i}` }), { onlineAtivo: false, agora: AGORA })).erro).toBeUndefined();
  await sql`update pedidos set status = 'pronto'`;
  return ids(await sql<{ id: number }[]>`select id from pedidos order by id`);
}

describe("sair para entrega", () => {
  test("grava a ordem das paradas e mantém cada saída separada", async () => {
    const [a, b, c, d] = await prontas(4) as [number, number, number, number];
    expect(await sairParaEntrega([c, a])).toBe(true);
    expect(await sairParaEntrega([d])).toBe(true);
    const lista = await entregasEmAndamento();
    expect(ids(lista)).toEqual([b, d, c, a]);
    expect(lista.map((p) => p.status)).toEqual(["pronto", "a_caminho", "a_caminho", "a_caminho"]);
    expect(lista[2]!.saida).toBe(lista[3]!.saida);
    expect(lista[1]!.saida).not.toBe(lista[2]!.saida);
  });

  test("dois entregadores não levam o mesmo pedido, e a saída é tudo ou nada", async () => {
    const [a, b] = await prontas(2) as [number, number];
    const saidas = await Promise.all([sairParaEntrega([a, b]), sairParaEntrega([a])]);
    expect(saidas.filter(Boolean)).toHaveLength(1);
    expect(await sairParaEntrega([a, b])).toBe(false);
  });

  test("desfazer a saída volta todas as paradas, ou nenhuma se alguma já foi entregue", async () => {
    const [a, b, c] = await prontas(3) as [number, number, number];
    await sairParaEntrega([a, b]);
    expect(await voltarSaida([a, b])).toBe(true);
    expect((await entregasEmAndamento()).every((p) => p.status === "pronto")).toBe(true);
    await sairParaEntrega([a, c]);
    await mudarStatus(a, "a_caminho", "concluido");
    expect(await voltarSaida([a, c])).toBe(false);
    expect((await entregasEmAndamento()).find((p) => p.id === c)!.status).toBe("a_caminho");
  });

  test("sobe e desce só dentro da mesma saída", async () => {
    const [a, b, c] = await prontas(3) as [number, number, number];
    await sairParaEntrega([a, b]);
    await sairParaEntrega([c]);
    expect(await moverParada(b, "antes")).toMatchObject({ lugar: 1 });
    expect(ids(await entregasEmAndamento())).toEqual([c, b, a]);
    expect(await moverParada(b, "antes")).toBeNull();
    await moverParada(a, "depois");
    expect(ids(await entregasEmAndamento())).toEqual([c, b, a]);
  });

  test("etapas da entrega: não pula a rua; entregue por engano volta com a mesma parada", async () => {
    const [a] = await prontas(1) as [number];
    expect(await mudarStatus(a, "pronto", "concluido")).toBe(false);
    expect(await mudarStatus(a, "pronto", "a_caminho")).toBe(false);
    await sairParaEntrega([a]);
    expect(await mudarStatus(a, "a_caminho", "concluido")).toBe(true);
    expect(await mudarStatus(a, "concluido", "a_caminho")).toBe(true);
    expect((await entregasEmAndamento())[0]).toMatchObject({ id: a, parada: 1 });
  });

  test("retirada não vai para a rua, nem mexendo direto no banco", async () => {
    await criarPedido(pedido(), { onlineAtivo: false, agora: AGORA });
    await sql`update pedidos set status = 'pronto'`;
    expect(await sairParaEntrega([1])).toBe(false);
    expect(await mudarStatus(1, "pronto", "concluido")).toBe(true);
    await expect(sql`update pedidos set status = 'a_caminho'`.execute()).rejects.toThrow("a_caminho_tem_parada");
    await expect(sql`update cidades set nome = '9,00'`.execute()).rejects.toThrow("cidade_tem_letras");
  });
});

describe("rota", () => {
  const paradas = [parada(1, "Holambra"), parada(2, "Cosmópolis", "Vila"), parada(3, "Artur Nogueira"), parada(4, "Cosmópolis", "Bela Vista", "Rua B, 10"), parada(5, "Cosmópolis", "Bela Vista", "Rua B, 9")];

  test("sem chave do Google, segue as cidades, o bairro e o número", async () => {
    expect(await melhorOrdem(LOJA, paradas, CIDADES)).toMatchObject({ calculada: false, ordem: [{ id: 5 }, { id: 4 }, { id: 2 }, { id: 3 }, { id: 1 }] });
  });

  test("saindo de outra cidade, começa por ela", async () => {
    const { ordem } = await melhorOrdem("Rua Cosmópolis, 10, Artur nogueira, SP", paradas, CIDADES);
    expect(ids(ordem)).toEqual([3, 5, 4, 2, 1]);
  });

  const comGoogle = (resposta: () => Response | Promise<Response>) => {
    vi.stubEnv("GOOGLE_MAPS_API_KEY", "chave");
    const chamada = vi.fn<typeof fetch>(async () => resposta());
    vi.stubGlobal("fetch", chamada);
    vi.spyOn(console, "error").mockImplementation(() => {});
    return chamada;
  };

  test("com a chave, usa a ordem do Google e sai e volta para a loja", async () => {
    const chamada = comGoogle(() => Response.json({ routes: [{ optimizedIntermediateWaypointIndex: [2, 0, 1] }] }));
    const r = await melhorOrdem(LOJA, paradas.slice(0, 3), CIDADES);
    expect(r.calculada).toBe(true);
    expect(ids(r.ordem)).toEqual([3, 1, 2]);
    const corpo = JSON.parse(chamada.mock.calls[0]![1]!.body as string);
    expect(corpo).toMatchObject({ origin: { address: LOJA }, destination: { address: LOJA }, optimizeWaypointOrder: true });
    expect(corpo.intermediates[0]).toEqual({ address: "Rua A, 1, Centro, Holambra - SP" });
    expect(chamada.mock.calls[0]![1]!.body).not.toContain("Ana");
  });

  test.each<[string, () => Response | Promise<Response>]>([
    ["fora do ar", () => Promise.reject(new Error("rede"))],
    ["recusou a chave", () => new Response("{}", { status: 403 })],
    ["não achou caminho", () => Response.json({})],
    ["repetiu uma parada", () => Response.json({ routes: [{ optimizedIntermediateWaypointIndex: [0, 0, 1] }] })],
  ])("Google %s: monta por cidade e não perde entrega", async (_, resposta) => {
    comGoogle(resposta);
    expect(await melhorOrdem(LOJA, paradas.slice(0, 3), CIDADES)).toMatchObject({ calculada: false, ordem: [{ id: 2 }, { id: 3 }, { id: 1 }] });
  });

  test("link leva todas as paradas na ordem e termina na loja", () => {
    const u = new URL(linkRota(LOJA, paradas.slice(0, 2)));
    expect(u.searchParams.get("destination")).toBe(LOJA);
    expect(u.searchParams.get("waypoints")).toBe("Rua A, 1, Centro, Holambra - SP|Rua A, 2, Vila, Cosmópolis - SP");
    expect(u.searchParams.has("origin")).toBe(false);
  });

  test("com 9 endereços de tamanho comum, o link cabe no limite do Google", () => {
    const longas = Array.from({ length: 9 }, (_, i) => parada(i, "Artur Nogueira", "Jardim Bela Vista Continuação", `Rua Doutor João Conceição de Araújo, ${1500 + i}`));
    expect(linkRota(LOJA, longas).length).toBeLessThan(2048);
  });

  test("endereço antigo, sem bairro separado", () => expect(enderecoNoMapa(parada(1, "Holambra", ""))).toBe("Rua A, 1, Holambra - SP"));
});

test.each([
  ["Picolé Máximo Clássico", "Picolés", "Máximo Clássico"], ["Pote Napolitano", "Potes de sorvete", "Napolitano"],
  ["Pote de açaí de 1 litro", "Potes de açaí", "Pote de açaí de 1 litro"], ["Pote de sorvete Flocos", "Potes de sorvete", "Flocos"],
  ["Pote 2 L", "Potes", "Pote 2 L"], ["Potes", "Potes", "Potes"], ["Picolé Light Açaí", "Picolés", "Light Açaí"],
])("nome curto de %s em %s", (nome, titulo, curto) => expect(nomeCurto(nome, titulo)).toBe(curto));

test.each([["1", "1"], ["199", "(19) 9"], ["1991234", "(19) 91234"], ["1933334444", "(19) 3333-4444"], ["19912345678", "(19) 91234-5678"], ["+55 19 91234-5678", "(19) 91234-5678"], ["(19) 91234-56789", "(19) 91234-5678"]])(
  "telefone enquanto digita: %s", (t, v) => expect(formatarDigitando(t)).toBe(v));
