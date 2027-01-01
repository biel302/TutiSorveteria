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

/** Desenho de cada linha: pote grande aberto com a tampa atrás, pote de açaí ou picolé mordido, nas cores do sabor. */
export function DesenhoProduto({ linha, cores = PADRAO[linha], volume, escala = 1 }: { linha: Linha; cores?: Cores[]; /** Escrito no rótulo do pote. */ volume?: string; escala?: number }) {
  // Encolhe apoiado no chão, no meio.
  const tamanho = escala === 1 ? undefined : `translate(${90 * (1 - escala)} ${150 * (1 - escala)}) scale(${escala})`;
  const [a, b = a, c = a] = cores as [Cores, Cores?, Cores?];
  if (linha === "sorvete") return (
    <svg viewBox="0 0 180 160" aria-hidden="true">
      <Luz />
      <g transform={tamanho}>
        <g transform="rotate(-7 90 60)"><rect x="24" y="8" width="132" height="88" rx="17" fill="#37140b" /><rect x="27" y="8" width="126" height="84" rx="15" fill="#55281a" /><rect x="38" y="19" width="104" height="62" rx="9" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="3" /></g>
        <Bola x={47} y={80} r={29} {...a} /><Bola x={133} y={80} r={29} {...c} /><Bola x={90} y={76} r={31} {...b} />
        <path d="M13 88h154l-7 50a16 16 0 0 1-16 14H36a16 16 0 0 1-16-14z" fill="#f4fafc" />
        <path d={`${dentes(30, 150, 99, 12)} V137 H30 Z`} fill="#8bd9f5" />
        <path d="M128 88h39l-7 50a16 16 0 0 1-16 14h-24z" fill="#3a1a10" opacity=".09" />
        <rect x="7" y="81" width="166" height="13" rx="6.5" fill="#fff" /><path d="M10 91h160" stroke="#3a1a10" strokeOpacity=".14" strokeWidth="3" strokeLinecap="round" />
        {volume && <text x="90" y="132" textAnchor="middle" fontFamily="var(--titulo)" fontWeight="800" fontSize="25" fill="#55281a">{volume}</text>}
      </g>
    </svg>
  );
  if (linha === "acai") return (
    <svg viewBox="0 0 180 160" aria-hidden="true">
      <Luz />
      <g transform={tamanho}>
        <g transform="rotate(9 90 50)"><ellipse cx="90" cy="48" rx="56" ry="43" fill="#8d5bb0" /><ellipse cx="90" cy="46" rx="56" ry="42" fill="#c79be0" /><ellipse cx="90" cy="46" rx="43" ry="31" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="3" /></g>
        <Bola x={62} y={74} r={28} {...a} /><Bola x={118} y={74} r={28} {...a} /><Bola x={90} y={68} r={30} {...a} />
        <path d="M28 82h124l-12 60a12 12 0 0 1-12 10H52a12 12 0 0 1-12-10z" fill="#d9b8ec" />
        <path d={`${dentes(39, 141, 95, 10)} L136 138 H44 Z`} fill="#6b2f74" />
        <path d="M114 82h38l-12 60a12 12 0 0 1-12 10h-22z" fill="#3a1a10" opacity=".12" />
        <rect x="21" y="75" width="138" height="13" rx="6.5" fill="#f6ebfc" /><path d="M25 85h130" stroke="#3a1a10" strokeOpacity=".14" strokeWidth="3" strokeLinecap="round" />
        {volume && <text x="90" y="127" textAnchor="middle" fontFamily="var(--titulo)" fontWeight="800" fontSize="23" fill="#fff">{volume}</text>}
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

/** Lê "500 ml" ou "2 litros" no nome ou na descrição: vai escrito no rótulo, e pote menor aparece menor. */
function tamanhoDoPote(p: Pick<Produto, "nome" | "descricao">) {
  const [, n, unidade] = /(\d+(?:,\d+)?)\s*(ml|l)(?:itros?)?\b/i.exec(`${p.nome} ${p.descricao}`) ?? [];
  if (!n) return {};
  const emMl = unidade!.toLowerCase() === "ml";
  const ml = Number(n.replace(",", ".")) * (emMl ? 1 : 1000);
  return { volume: `${n} ${emMl ? "ml" : "L"}`, escala: ml < 750 ? 0.74 : ml < 1500 ? 0.87 : 1 };
}

/** Foto do produto; sem foto, o desenho. */
export function Figura({ produto: p }: { produto: Pick<Produto, "nome" | "descricao" | "imagem_id" | "linha"> }) {
  return p.imagem_id
    ? <img src={`/foto/${p.imagem_id}`} alt="" width={300} height={300} loading="lazy" />
    : <DesenhoProduto linha={p.linha} cores={coresDe(p)} {...tamanhoDoPote(p)} />;
}

export function Marca({ tamanho = 64 }: { tamanho?: number }) {
  return <img src="/logo.png" alt="" width={tamanho} height={tamanho} />;
}
