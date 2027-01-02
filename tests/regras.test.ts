import { createHmac } from "node:crypto";
import { describe, expect, test } from "vitest";
import { lerInteiro, lerReais, precoEstranho, reais } from "@/lib/dinheiro";
import { tipoDaFoto } from "@/lib/fotos";
import { proximaEntrega, quandoChega } from "@/lib/janelas";
import { situacaoLoja, type Horario } from "@/lib/loja";
import { assinaturaValida } from "@/lib/mercadopago";
import { conferirSenha, criptografarSenha } from "@/lib/senha";
import { lerTelefone, mostrarTelefone } from "@/lib/telefone";
import { faltaNoEndereco } from "@/lib/endereco";
import { previsao } from "@/lib/previsao";
import { linkWhatsApp, textoSacola } from "@/lib/whatsapp";

test.each([["12", 12], [" 1.200 ", 1200], ["0", 0], ["1.5", null], ["-3", null], ["", null], ["doze", null]])("lerInteiro(%s) = %s", (t, v) => expect(lerInteiro(t)).toBe(v));

test.each([[37000, 3700, true], [1200, 3700, true], [6300, 3600, true], [1900, 3600, true], [3900, 3700, false], [3700, 3700, false], [3700, undefined, false], [37000, undefined, true]])(
  "precoEstranho(%s, era %s) = %s", (novo, antes, v) => expect(precoEstranho(novo, antes)).toBe(v));

test.each([["19,50", 1950], ["19.5", 1950], ["R$ 1.234,50", 123450], ["1.234", 123400], ["8", 800], ["0", 0], ["0,29", 29], ["abc", null], ["-5", null], ["", null], ["1,999", null]])(
  "lerReais(%s) = %s", (t, v) => expect(lerReais(t)).toBe(v));

test.each([["(11) 91234-5678", "11912345678"], ["+55 11 91234-5678", "11912345678"], ["011 3333-4444", "1133334444"], ["55 99123-4567", "55991234567"], ["91234-5678", null]])(
  "lerTelefone(%s) = %s", (t, v) => expect(lerTelefone(t)).toBe(v));
test("mostra telefone", () => expect(mostrarTelefone("11912345678")).toBe("(11) 91234-5678"));

// 2026-06-10 é uma quarta-feira
const em = (h: string, dia = 10) => new Date(`2026-06-${dia}T${h}:00-03:00`);
const horarios = (m: Record<number, Horario>): Horario[] => Array.from({ length: 7 }, (_, i) => m[i] ?? null);
test.each<[string, Record<number, Horario>, Date, boolean, string]>([
  ["aberta", { 3: ["13:00", "22:00"] }, em("13:00"), true, "Aberto até 22h"],
  ["fechou agora", { 3: ["13:00", "22:00"] }, em("22:00"), false, "Abrimos quarta às 13h"],
  ["abre mais tarde", { 3: ["13:30", "22:00"] }, em("09:00"), false, "Abrimos hoje às 13h30"],
  ["abre amanhã", { 4: ["09:00", "22:00"] }, em("09:00"), false, "Abrimos amanhã às 9h"],
  ["depois da meia-noite", { 3: ["18:00", "01:00"] }, em("00:30", 11), true, "Aberto até 1h"],
  ["passou da madrugada", { 3: ["18:00", "01:00"] }, em("01:00", 11), false, "Abrimos quarta às 18h"],
  ["nunca abre", {}, em("12:00"), false, "Fechado"],
])("horário: %s", (_, h, agora, aberta, texto) => {
  expect(situacaoLoja({ pausada: false, horarios: horarios(h) }, agora)).toEqual({ aberta, texto });
});

describe("próxima entrega", () => {
  const janelas = [{ id: 2, limite: "17:15", de: "18:00", ate: "19:00" }, { id: 1, limite: "11:15", de: "12:00", ate: "13:00" }];
  const aberto: Horario = ["13:00", "22:00"];
  const horarios = [aberto, null, aberto, aberto, aberto, aberto, aberto]; // fechada na segunda
  // 10/01/2026 é sábado.
  test.each([
    ["2026-01-10T00:05", "hoje, entre 12h e 13h"],
    ["2026-01-10T11:15", "hoje, entre 12h e 13h"],
    ["2026-01-10T11:16", "hoje, entre 18h e 19h"],
    ["2026-01-10T17:15", "hoje, entre 18h e 19h"],
    ["2026-01-10T17:16", "amanhã, entre 12h e 13h"],
    ["2026-01-11T22:30", "terça, entre 12h e 13h"],
    ["2026-01-12T09:00", "amanhã, entre 12h e 13h"],
  ])("pedido em %s chega %s", (quando, texto) => {
    const agora = new Date(`${quando}:30-03:00`);
    expect(quandoChega(proximaEntrega({ janelas, horarios }, agora)!, agora)).toBe(texto);
  });
  test("sem saídas ou sem dia aberto, não há horário", () => {
    expect(proximaEntrega({ janelas: [], horarios })).toBeNull();
    expect(proximaEntrega({ janelas, horarios: horarios.map(() => null) })).toBeNull();
  });
});

test("assinatura do Mercado Pago", () => {
  const v1 = createHmac("sha256", "segredo-de-teste").update("id:abc123;request-id:r1;ts:1700000000;").digest("hex");
  const ok = { assinatura: `ts=1700000000,v1=${v1}`, requestId: "r1", dataId: "ABC123" };
  expect(assinaturaValida(ok)).toBe(true);
  expect(assinaturaValida({ ...ok, dataId: "999" })).toBe(false);
  expect(assinaturaValida({ ...ok, assinatura: null })).toBe(false);
  expect(assinaturaValida({ ...ok, assinatura: "ts=1,v1=zz" })).toBe(false);
});

test("senha", async () => {
  const guardada = await criptografarSenha("gelato123");
  expect(await conferirSenha("gelato123", guardada)).toBe(true);
  expect(await conferirSenha("gelato124", guardada)).toBe(false);
});

test("foto é reconhecida pelo conteúdo", () => {
  expect(tipoDaFoto(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  expect(tipoDaFoto(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
});

test("mensagem do WhatsApp leva itens e total", () => {
  const t = textoSacola([{ nome: "Copo", quantidade: 2, preco: 1900 }]);
  expect(t).toContain(`2x Copo: ${reais(3800)}`);
  expect(linkWhatsApp("11912345678", "a&b")).toBe("https://wa.me/5511912345678?text=a%26b");
});

test("mensagem do WhatsApp leva o que já foi preenchido na sacola", () => {
  const itens = [{ nome: "Copo", quantidade: 1, preco: 1800 }];
  const t = textoSacola(itens, { nome: "Maria", receber: "Entregar em Rua A, 10, Centro, Holambra", taxa: 800, pagar: "Pagamento: Pix" }).replace(/\u00a0/g, " ");
  expect(t).toContain("Entrega: R$ 8,00\nTotal: R$ 26,00\nEntregar em Rua A, 10, Centro, Holambra\nPagamento: Pix\nNome: Maria");
  expect(textoSacola(itens, { nome: " ", taxa: null })).toBe(textoSacola(itens));
});

test("previsão vira horário só quando o prazo é em minutos e ainda não passou", () => {
  const desde = new Date("2026-01-10T21:00:00Z"); // 18:00 em Brasília
  expect(previsao("40 a 60 minutos", desde, desde)).toBe("entre 18:40 e 19:00");
  expect(previsao("20 minutos", desde, desde)).toBe("por volta das 18:20");
  expect(previsao("1 hora", desde, desde)).toBeNull();
  expect(previsao("40 a 60 minutos", desde, new Date("2026-01-10T22:01:00Z"))).toBeNull();
});

test("endereço de entrega precisa do número da casa", () => {
  for (const ok of ["Rua A, 10", "Rua 7 de Setembro, 45", "Estrada do Sítio, s/n", "Rua das Flores sem número"]) expect(faltaNoEndereco(ok), ok).toBeNull();
  for (const ruim of ["", "Rua", "Rua das Flores", "Rua 7 de Setembro"]) expect(faltaNoEndereco(ruim), ruim).toMatch(/número/);
});
