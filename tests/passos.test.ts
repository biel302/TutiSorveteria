import { expect, test } from "vitest";
import { passoPermitido, proximoPasso } from "@/lib/passos";

test("primeira compra passa por todos os passos", () => {
  expect(proximoPasso("sacola", ["entrega", "dados", "pagamento"], false)).toBe("entrega");
  expect(proximoPasso("entrega", ["dados", "pagamento"], false)).toBe("dados");
  expect(proximoPasso("dados", ["pagamento"], false)).toBe("pagamento");
  expect(proximoPasso("pagamento", [], false)).toBe("conferir");
});

test("quem já comprou vai da sacola para conferir, e volta para lá depois de mudar algo", () => {
  expect(proximoPasso("sacola", ["pagamento"], false)).toBe("conferir");
  expect(proximoPasso("entrega", ["pagamento"], true)).toBe("conferir");
  expect(proximoPasso("entrega", [], false)).toBe("conferir");
});

test("não dá para pular um passo incompleto pelo endereço da página", () => {
  expect(passoPermitido("conferir", ["entrega", "pagamento"])).toBe("entrega");
  expect(passoPermitido("conferir", ["sacola"])).toBe("sacola");
  expect(passoPermitido("conferir", ["pagamento"])).toBe("conferir");
  expect(passoPermitido("entrega", ["entrega", "dados"])).toBe("entrega");
  expect(passoPermitido("inventado", [])).toBe("sacola");
  expect(passoPermitido(null, [])).toBe("sacola");
});
