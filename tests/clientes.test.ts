import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { acharOuCriar, apagarCliente, criarCodigo, guardarDoPedido, pedidosDoCliente, usarCodigo } from "@/lib/cliente";
import { sql } from "@/lib/db";
import { linkGoogle, quemEntrou } from "@/lib/google";
import { criarPedido } from "@/lib/pedidos";
import { AGORA, montarLoja, pedido } from "./apoio";

beforeEach(montarLoja);
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
afterAll(() => sql.end());

const ANA = "ana@exemplo.com";

describe("código por e-mail", () => {
  test("entra uma vez só com o código certo", async () => {
    const codigo = (await criarCodigo(ANA, "1.1.1.1"))!;
    expect(codigo).toMatch(/^\d{6}$/);
    expect(await usarCodigo("outra@exemplo.com", codigo)).toBe(false);
    expect(await usarCodigo(ANA, codigo)).toBe(true);
    expect(await usarCodigo(ANA, codigo)).toBe(false);
  });
  test("dois usos ao mesmo tempo: um entra", async () => {
    const codigo = (await criarCodigo(ANA, "1.1.1.1"))!;
    expect((await Promise.all([usarCodigo(ANA, codigo), usarCodigo(ANA, codigo)])).filter(Boolean)).toHaveLength(1);
  });
  test("depois de 5 erros, nem o certo entra", async () => {
    const codigo = (await criarCodigo(ANA, "1.1.1.1"))!;
    const errado = codigo === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) expect(await usarCodigo(ANA, errado)).toBe(false);
    expect(await usarCodigo(ANA, codigo)).toBe(false);
  });
  test("vence em 10 minutos, e só vale o último", async () => {
    const velho = (await criarCodigo(ANA, "1.1.1.1"))!, novo = (await criarCodigo(ANA, "1.1.1.1"))!;
    if (velho !== novo) expect(await usarCodigo(ANA, velho)).toBe(false);
    await sql`update codigos_cliente set criado_em = now() - interval '11 minutes'`;
    expect(await usarCodigo(ANA, novo)).toBe(false);
  });
  test("limita códigos por e-mail e por aparelho", async () => {
    for (let i = 0; i < 3; i++) expect(await criarCodigo(ANA, "1.1.1.1")).not.toBeNull();
    expect(await criarCodigo(ANA, "2.2.2.2")).toBeNull();
    for (let i = 0; i < 12; i++) expect(await criarCodigo(`p${i}@exemplo.com`, "1.1.1.1")).not.toBeNull();
    expect(await criarCodigo("mais@exemplo.com", "1.1.1.1")).toBeNull();
  });
});

describe("Google", () => {
  const resposta = (m: object = {}) => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "loja"); vi.stubEnv("GOOGLE_CLIENT_SECRET", "s"); vi.stubEnv("SITE_URL", "https://loja.exemplo");
    const corpo = { iss: "https://accounts.google.com", aud: "loja", exp: Date.now() / 1000 + 60, nonce: "estado", sub: "g1", email: "Ana@exemplo.com", email_verified: true, name: "Ana", ...m };
    vi.stubGlobal("fetch", async () => Response.json({ id_token: `x.${Buffer.from(JSON.stringify(corpo)).toString("base64url")}.x` }));
  };
  test("lê quem entrou", async () => {
    resposta();
    expect(await quemEntrou("c", "estado", "prova")).toEqual({ googleId: "g1", email: ANA, nome: "Ana" });
    expect(new URL(linkGoogle("e", "p")).searchParams.get("redirect_uri")).toBe("https://loja.exemplo/entrar/google/volta");
  });
  test.each([["de outro site", { aud: "outro" }], ["vencida", { exp: 1 }], ["de outra tentativa", { nonce: "x" }], ["com e-mail não confirmado", { email_verified: false }], ["de outro emissor", { iss: "https://mal.exemplo" }]])(
    "recusa identidade %s", async (_, m) => { resposta(m); await expect(quemEntrou("c", "estado", "prova")).rejects.toThrow(); });
});

test("e-mail e Google da mesma pessoa são a mesma conta", async () => {
  const id = await acharOuCriar({ email: ANA });
  expect(await acharOuCriar({ email: ANA, googleId: "g1", nome: "Ana" })).toBe(id);
  expect(await acharOuCriar({ email: "novo@exemplo.com", googleId: "g1" })).toBe(id);
  expect(await acharOuCriar({ email: "bia@exemplo.com" })).not.toBe(id);
});

test("cada um vê só os seus pedidos; apagar a conta mantém a venda", async () => {
  const ana = await acharOuCriar({ email: ANA }), bia = await acharOuCriar({ email: "bia@exemplo.com" });
  const p = pedido();
  await criarPedido(p, { onlineAtivo: false, agora: AGORA, clienteId: ana });
  await guardarDoPedido(ana, { nome: "Ana", telefone: "11912345678", cidade_id: null, endereco: "", bairro: "", complemento: "" });
  expect(await pedidosDoCliente(ana)).toMatchObject([{ token: p.token }]);
  expect(await pedidosDoCliente(bia)).toHaveLength(0);
  await apagarCliente(ana);
  expect(await sql`select cliente_id from pedidos`).toMatchObject([{ cliente_id: null }]);
});
