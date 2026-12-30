import type { Pedido } from "./pedido-tipos.ts";

type Parada = Pick<Pedido, "id" | "endereco" | "bairro" | "cidade">;

/** O link do Google Maps aceita até 9 paradas entre a saída e o destino. */
export const MAXIMO_PARADAS = 9;

// shortcut: todas as cidades atendidas ficam em SP; vira campo da cidade se um dia passar da divisa.
/** Sem complemento: "apto 12, portão azul" confunde a busca do mapa. */
export const enderecoNoMapa = (p: Pick<Parada, "endereco" | "bairro" | "cidade">) =>
  [p.endereco, p.bairro, p.cidade && `${p.cidade} - SP`].filter(Boolean).join(", ");

const BASE = "https://www.google.com/maps/dir/?api=1&travelmode=driving&dir_action=navigate";
/** Sem origem no link, o Google Maps parte de onde o celular está. */
export const linkParada = (p: Parada) => `${BASE}&destination=${encodeURIComponent(enderecoNoMapa(p))}`;

/** Todas as paradas, na ordem, e a volta para a loja. */
export function linkRota(loja: string, paradas: Parada[]): string {
  const montar = (lista: Parada[]) =>
    `${BASE}&destination=${encodeURIComponent(loja)}&waypoints=${lista.map((p) => encodeURIComponent(enderecoNoMapa(p))).join("%7C")}`;
  const vao = paradas.slice(0, MAXIMO_PARADAS);
  const link = montar(vao);
  // O Google recusa links com mais de 2.048 letras: rua, número e cidade ainda bastam para achar.
  return link.length <= 2048 ? link : montar(vao.map((p) => ({ ...p, bairro: "" })));
}

export const calculoDeRotaAtivo = () => Boolean(process.env.GOOGLE_MAPS_API_KEY);

/**
 * Melhor ordem de entrega. Com a chave do Google, quem calcula é ele; sem a chave, ou se ele
 * falhar, agrupa por cidade (na ordem cadastrada) e bairro. Entregar não pode depender do Google.
 */
export async function melhorOrdem<P extends Parada>(loja: string, paradas: P[], cidades: string[]): Promise<{ ordem: P[]; calculada: boolean }> {
  if (paradas.length > 1 && loja && calculoDeRotaAtivo()) {
    try {
      return { ordem: await ordemDoGoogle(loja, paradas), calculada: true };
    } catch (e) {
      console.error("Google não calculou a rota", e instanceof Error ? e.message : e);
    }
  }
  return { ordem: ordemPorCidade(paradas, cidades), calculada: false };
}

export function ordemPorCidade<P extends Parada>(paradas: P[], cidades: string[]): P[] {
  const lugar = (p: P) => { const i = cidades.indexOf(p.cidade ?? ""); return i < 0 ? cidades.length : i; };
  return [...paradas].sort((a, b) =>
    lugar(a) - lugar(b) || a.bairro.localeCompare(b.bairro, "pt-BR") || (a.endereco ?? "").localeCompare(b.endereco ?? "", "pt-BR", { numeric: true }));
}

async function ordemDoGoogle<P extends Parada>(loja: string, paradas: P[]): Promise<P[]> {
  const r = await fetch(`${process.env.GOOGLE_ROUTES_URL ?? "https://routes.googleapis.com"}/directions/v2:computeRoutes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY!,
      "X-Goog-FieldMask": "routes.optimizedIntermediateWaypointIndex",
    },
    body: JSON.stringify({
      origin: { address: loja },
      destination: { address: loja },
      intermediates: paradas.map((p) => ({ address: enderecoNoMapa(p) })),
      travelMode: "DRIVE",
      optimizeWaypointOrder: true,
      languageCode: "pt-BR",
      regionCode: "BR",
    }),
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`respondeu ${r.status}`);
  const { routes } = (await r.json()) as { routes?: { optimizedIntermediateWaypointIndex?: number[] }[] };
  const indices = routes?.[0]?.optimizedIntermediateWaypointIndex ?? [];
  // Um índice repetido ou faltando faria sumir uma entrega.
  if (indices.length !== paradas.length || new Set(indices).size !== paradas.length || indices.some((i) => !paradas[i])) throw new Error("ordem incompleta");
  return indices.map((i) => paradas[i]!);
}
