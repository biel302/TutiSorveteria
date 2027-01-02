import { sql } from "./db.ts";
import { curta, FUSO } from "./hora.ts";
import { proximaEntrega, type Janela } from "./janelas.ts";
import type { Promocoes } from "./promocoes.ts";

export { curta, FUSO };

/** ["13:00", "22:00"]; null = fechado. Fechar antes de abrir significa depois da meia-noite. */
export type Horario = [string, string] | null;
export type Loja = Promocoes & {
  nome: string;
  whatsapp: string;
  endereco: string;
  /** De onde saem as entregas; vazio = da loja. Só para a equipe: nunca mostrar ao cliente. */
  endereco_saida: string;
  instagram: string;
  pausada: boolean;
  pedido_minimo: number;
  /** "40 a 60 minutos"; vazio enquanto a loja não informar. */
  prazo_entrega: string;
  /** O cliente do site pode buscar na loja? */
  retirada: boolean;
  prazo_retirada: string;
  horarios: Horario[];
  janelas: Janela[];
  /** 0 = domingo. Separado dos dias em que a loja abre. */
  dias_entrega: number[];
};

export const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;

export async function lerLoja(): Promise<Loja> {
  const [loja] = await sql<Loja[]>`select nome, whatsapp, endereco, endereco_saida, instagram, pausada, pedido_minimo, prazo_entrega, retirada, prazo_retirada, horarios, dias_entrega,
    frete_gratis, picoles_minimo, picoles_desconto, brinde, brinde_pedidos,
    (select coalesce(json_agg(json_build_object('id', id, 'limite', to_char(limite, 'HH24:MI'), 'de', to_char(de, 'HH24:MI'), 'ate', to_char(ate, 'HH24:MI')) order by de), '[]') from janelas) as janelas
    from configuracao`;
  return loja!;
}

export const pontoDeSaida = (loja: Loja) => loja.endereco_saida || loja.endereco;

export type Cidade = { id: number; nome: string; taxa: number };
export const listarCidades = () => sql<Cidade[]>`select id, nome, taxa from cidades order by posicao, id`;

/** Há quantos minutos aconteceu. */
export const minutosDesde = (d: Date) => Math.max(0, Math.floor((Date.now() - d.getTime()) / 60_000));

function agoraNaLoja(agora: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: FUSO, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(agora)
      .map((x) => [x.type, x.value]),
  );
  return { dia: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday!), hora: `${p.hour}:${p.minute}` };
}

/** Diz se a loja recebe pedidos agora e o texto que o cliente vê. */
export function situacaoLoja(loja: Pick<Loja, "pausada" | "horarios">, agora = new Date()): { aberta: boolean; texto: string } {
  if (loja.pausada) return { aberta: false, texto: "Pedidos pausados no momento" };
  const { dia, hora } = agoraNaLoja(agora);
  const hoje = loja.horarios[dia] ?? null;
  const ontem = loja.horarios[(dia + 6) % 7] ?? null;

  if (ontem && ontem[1] <= ontem[0] && hora < ontem[1]) return { aberta: true, texto: `Aberto até ${curta(ontem[1])}` };
  if (hoje && hora >= hoje[0] && (hoje[1] <= hoje[0] || hora < hoje[1])) return { aberta: true, texto: `Aberto até ${curta(hoje[1])}` };
  if (hoje && hora < hoje[0]) return { aberta: false, texto: `Abrimos hoje às ${curta(hoje[0])}` };
  for (let i = 1; i <= 7; i++) {
    const h = loja.horarios[(dia + i) % 7];
    if (h) return { aberta: false, texto: `Abrimos ${i === 1 ? "amanhã" : DIAS[(dia + i) % 7]} às ${curta(h[0])}` };
  }
  return { aberta: false, texto: "Fechado" };
}

/** O site recebe pedidos agora? Com saídas marcadas, recebe a qualquer hora: o pedido espera a próxima. */
export function situacaoSite(loja: Loja, agora = new Date()) {
  return !loja.pausada && proximaEntrega(loja, agora) ? { aberta: true, texto: "Recebendo pedidos" } : situacaoLoja(loja, agora);
}
