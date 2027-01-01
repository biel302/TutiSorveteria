import type { Produto } from "@/lib/cardapio";
import type { Linha } from "@/lib/linhas";

/** `fundo` é a cor do cartão quando a do sorvete, clareada, ficaria sem graça. */
type Cores = { cor: string; mescla?: string; pedacos?: boolean; fundo?: string };

/** Lascas de chocolate ou de fruta, sempre nos mesmos lugares da bola. */
const LASCAS = [[-.55, .05, 20], [-.2, -.45, -40], [.35, -.1, 60], [-.1, .2, 10], [.5, -.45, -20], [.6, .25, 35], [-.5, -.35, 75], [.1, -.75, 5]] as const;

/** Bola de sorvete com a saia irregular que a colher deixa. */
function Bola({ x, y, r, cor, mescla, pedacos }: Cores & { x: number; y: number; r: number }) {
  const saia = `M${-r * 1.06} ${r * .5} C${-r * 1.2} ${-r * .85} ${-r * .55} ${-r * 1.08} 0 ${-r * 1.08} S${r * 1.2} ${-r * .85} ${r * 1.06} ${r * .5} q${-r * .12} ${r * .32} ${-r * .36} ${r * .06} q${-r * .18} ${r * .4} ${-r * .46} ${r * .06} q${-r * .2} ${r * .34} ${-r * .46} 0 q${-r * .26} ${r * .36} ${-r * .46} ${-r * .02} q${-r * .24} ${r * .2} ${-r * .38} ${-r * .1}z`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={saia} fill={cor} />
      {mescla && !pedacos && <path d={`M${-r * .85} ${-r * .05} q${r * .4} ${-r * .5} ${r * .8} ${-r * .1} t${r * .85} ${-r * .15} M${-r * .6} ${-r * .6} q${r * .5} ${-r * .35} ${r * 1.1} ${r * .05}`} fill="none" stroke={mescla} strokeWidth={r * .17} strokeLinecap="round" />}
      {mescla && pedacos && LASCAS.map(([a, b, g]) => <rect key={g} x={-r * .1} y={-r * .05} width={r * .2} height={r * .1} rx={r * .03} fill={mescla} transform={`translate(${a * r} ${b * r}) rotate(${g})`} />)}
      <path d={saia} fill="url(#luz-da-bola)" />
      <path d={`M${-r * .62} ${-r * .42} q${r * .22} ${-r * .4} ${r * .62} ${-r * .44}`} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth={r * .11} strokeLinecap="round" />
    </g>
  );
}

const Luz = () => (
  <defs>
    <radialGradient id="luz-da-bola" cx=".35" cy=".22" r=".95">
      <stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#3a1a10" stopOpacity=".34" />
    </radialGradient>
  </defs>
);

/** Recorte em dentes da borda da logo, na faixa dos potes. */
const dentes = (de: number, ate: number, y: number, n: number) => {
  const l = (ate - de) / n;
  return `M${de} ${y} ${Array.from({ length: n }, () => `l${l / 2} 6 l${l / 2} -6`).join(" ")}`;
};

const PADRAO: Record<Linha, Cores[]> = {
  sorvete: [{ cor: "#7a4630" }, { cor: "#fbeebb" }, { cor: "#f28a9b" }],
  acai: [{ cor: "#5b2a58", fundo: "#b57fd6" }],
  picole: [{ cor: "#7a4a32", mescla: "#fbeebb" }],
};

/** Desenho de cada linha: pote grande, pote de açaí ou picolé mordido, nas cores do sabor. */
export function DesenhoProduto({ linha, cores = PADRAO[linha], escala = 1 }: { linha: Linha; cores?: Cores[]; escala?: number }) {
  // Encolhe apoiado no chão, no meio.
  const tamanho = escala === 1 ? undefined : `translate(${90 * (1 - escala)} ${150 * (1 - escala)}) scale(${escala})`;
  const [a, b = a, c = a] = cores as [Cores, Cores?, Cores?];
  if (linha === "sorvete") return (
    <svg viewBox="0 0 180 160" aria-hidden="true">
      <Luz />
      <g transform={tamanho}>
      <Bola x={56} y={52} r={33} {...a} /><Bola x={124} y={52} r={33} {...c} /><Bola x={90} y={44} r={36} {...b} />
      <path d="M17 74h146l-9 69a13 13 0 0 1-13 11H39a13 13 0 0 1-13-11z" fill="#e6f4fa" />
      <path d={`${dentes(20, 160, 92, 14)} L154.5 140 H25.5 Z`} fill="#8bd9f5" />
      <path d="M120 74h43l-9 69a13 13 0 0 1-13 11h-32z" fill="#3a1a10" opacity=".08" />
      <rect x="10" y="68" width="160" height="15" rx="7.5" fill="#55281a" /><path d="M19 73h100" stroke="#fff" strokeOpacity=".3" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
  if (linha === "acai") return (
    <svg viewBox="0 0 180 160" aria-hidden="true">
      <Luz />
      <g transform={tamanho}>
      <Bola x={66} y={54} r={31} {...a} /><Bola x={114} y={54} r={31} {...a} /><Bola x={90} y={40} r={31} {...a} />
      <path d="M31 72h118l-13 73a11 11 0 0 1-11 9H55a11 11 0 0 1-11-9z" fill="#c79be0" />
      <path d={`${dentes(34.5, 145.5, 92, 11)} L138 138 H42 Z`} fill="#6b2f74" />
      <path d="M112 72h37l-13 73a11 11 0 0 1-11 9h-22z" fill="#3a1a10" opacity=".14" />
      <rect x="24" y="66" width="132" height="14" rx="7" fill="#f4e6fb" /><path d="M33 71h82" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
  return (
    <svg viewBox="0 0 180 160" aria-hidden="true">
      <g transform="rotate(14 90 80)">
        <rect x="81" y="108" width="18" height="46" rx="9" fill="#e5bf8c" /><path d="M86 118v26" stroke="#b98a50" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M54 46a36 36 0 0 1 72 0v60a10 10 0 0 1-10 10H64a10 10 0 0 1-10-10z" fill={a.cor} />
        <path d="M126 46v4c-7 3-12-2-15-8-7 1-12-3-12-10-5-2-8-7-6-13 0-4 2-7 5-8a36 36 0 0 1 28 35z" fill="#fffaf0" />
        <path d="M126 50c-7 3-12-2-15-8-7 1-12-3-12-10-5-2-8-7-6-13" fill="none" stroke={a.mescla ?? "#fbeebb"} strokeWidth="5" strokeLinecap="round" />
        {a.pedacos && LASCAS.map(([x, y, g]) => <rect key={g} x="-4" y="-2" width="8" height="4" rx="1" fill={a.mescla} transform={`translate(${84 + x * 34} ${80 + y * 32}) rotate(${g})`} />)}
        <path d="M68 50v44" stroke="#fff" strokeOpacity=".4" strokeWidth="7" strokeLinecap="round" />
        <path d="M112 62h14v44a10 10 0 0 1-10 10h-10z" fill="#3a1a10" opacity=".14" />
      </g>
    </svg>
  );
}

/** Cores do sabor, pelo que diz o nome do produto. A primeira regra que servir vale. */
const CORES_DO_NOME: [RegExp, Cores[]][] = [
  [/napolitano/i, PADRAO.sorvete],
  [/leitinho|ninho/i, [{ cor: "#f6e6c8", mescla: "#5b3324" }]],
  [/morango do nordeste/i, [{ cor: "#fdf0d8", mescla: "#c8202f", fundo: "#f28a9b" }]],
  [/amarena|cereja|frutas vermelhas/i, [{ cor: "#f6c6cf", mescla: "#a3203a" }]],
  [/cookies/i, [{ cor: "#f3e9da", mescla: "#3d2a24", pedacos: true }]],
  [/flocos/i, [{ cor: "#fff4dc", mescla: "#4a2a1e", pedacos: true }]],
  [/amendoim|pa[çc]oca|doce de leite|caramelo/i, [{ cor: "#dba765" }]],
  [/chocolate.*peda[çc]os/i, [{ cor: "#7a4630", mescla: "#3a1a10", pedacos: true, fundo: "#d08a55" }]],
  [/chocolate|gianduia|cl[áa]ssico|brigadeiro|caf[ée]/i, [{ cor: "#8a5238", fundo: "#d08a55" }]],
  [/a[çc]a[íi]|uva/i, PADRAO.acai],
  [/morango/i, [{ cor: "#f28a9b" }]],
  [/pistache|lim[ãa]o|menta|kiwi/i, [{ cor: "#bfd884" }]],
  [/maracuj[áa]|manga|abacaxi|milho/i, [{ cor: "#f7c64b" }]],
  [/iogurte/i, [{ cor: "#cfe3f7" }]],
  [/coco|creme|baunilha/i, [{ cor: "#fbeebb" }]],
];
const coresDe = (p: Pick<Produto, "nome" | "linha">) => CORES_DO_NOME.find(([nome]) => nome.test(p.nome))?.[1] ?? PADRAO[p.linha];

/** Cor de fundo do produto na vitrine: a do próprio sabor, clareada no CSS. */
export function corDoSabor(p: Pick<Produto, "nome" | "linha">) {
  const ultima = coresDe(p).at(-1)!;
  return ultima.fundo ?? ultima.cor;
}

/** Pote menor aparece menor: lê "500 ml" ou "2 litros" no nome. */
function escala(nome: string) {
  const [, n, unidade] = /(\d+(?:,\d+)?)\s*(ml|l)/i.exec(nome) ?? [];
  const ml = Number(n?.replace(",", ".")) * (unidade?.toLowerCase() === "ml" ? 1 : 1000);
  return ml < 750 ? 0.72 : ml < 1500 ? 0.86 : 1;
}

/** Foto do produto; sem foto, o desenho. */
export function Figura({ produto: p }: { produto: Pick<Produto, "nome" | "imagem_id" | "linha"> }) {
  return p.imagem_id
    ? <img src={`/foto/${p.imagem_id}`} alt="" width={300} height={300} loading="lazy" />
    : <DesenhoProduto linha={p.linha} cores={coresDe(p)} escala={escala(p.nome)} />;
}

export function Marca({ tamanho = 64 }: { tamanho?: number }) {
  return <img src="/logo.png" alt="" width={tamanho} height={tamanho} />;
}
