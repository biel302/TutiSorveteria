import type { Desenho, Produto } from "@/lib/cardapio";

type Cores = { cor: string; cor_mescla?: string | null; pedacos?: boolean };

/** Lascas de chocolate, sempre nos mesmos lugares. */
const LASCAS = [[14, 20, 25], [30, 13, -30], [47, 24, 70], [63, 15, 10], [80, 23, -45], [99, 16, 30], [20, 38, -60], [39, 42, 15], [57, 37, 50], [74, 43, -15], [92, 39, 65], [107, 34, 5], [15, 57, 40], [33, 61, -20], [51, 55, 80], [68, 62, 25], [85, 57, -50], [103, 60, 10], [27, 72, 60], [61, 73, -35], [95, 73, 45]] as const;

/** Cuba de sorvete vista de cima, com as dobras que a espátula deixa. */
export function Cuba({ cor, cor_mescla, pedacos, variacao = 0 }: Cores & { variacao?: number }) {
  // Cada dobra cobre a de trás; o degradê escurece onde uma encosta na outra.
  const crista = (k: number) => {
    const y = 9 + k * 14.5, a = 8 + ((variacao + k * 2) % 4), v = ((variacao * 5 + k * 7) % 9) - 4;
    return `M4 ${y + 5} C${16 + v} ${y - a} ${28 + v} ${y - a} ${41 + v} ${y + 4} S${62 + v} ${y - a + 1} ${76 + v} ${y + 4} S${100 + v} ${y - a} 116 ${y + 5}`;
  };
  return (
    <svg viewBox="0 0 120 84" aria-hidden="true" className="cuba">
      <defs>
        <linearGradient id="dobra" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".12" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".3" stopColor="#3a1a10" stopOpacity="0" /><stop offset=".62" stopColor="#3a1a10" stopOpacity=".26" />
        </linearGradient>
        <clipPath id="fundo-cuba"><rect x="6" y="6" width="108" height="72" rx="7" /></clipPath>
      </defs>
      <rect width="120" height="84" rx="10" fill="#b3c0c4" />
      <rect x="1.5" y="1" width="117" height="80" rx="9" fill="#f4f8f9" />
      <g clipPath="url(#fundo-cuba)">
        <g transform={variacao % 2 ? "matrix(-1 0 0 1 120 0)" : undefined}>
          <rect width="120" height="84" fill={cor} /><rect width="120" height="84" fill="#3a1a10" opacity=".18" />
          {[0, 1, 2, 3, 4].map((k) => (
            <g key={k}>
              <path d={`${crista(k)} V${40 + k * 14.5} H4Z`} fill={cor} />
              <path d={`${crista(k)} V${40 + k * 14.5} H4Z`} fill="url(#dobra)" />
              {cor_mescla && !pedacos && <path d={crista(k)} transform="translate(0 4.5)" fill="none" stroke={cor_mescla} strokeWidth={k % 2 ? 3 : 5} strokeLinecap="round" strokeDasharray={k % 2 ? "26 9 40 14" : "46 12 18 8"} strokeOpacity=".92" />}
            </g>
          ))}
          {pedacos && LASCAS.map(([x, y, g]) => <rect key={x} x={x - 2.8} y={y - 1.2} width="5.6" height="2.4" rx=".8" fill={cor_mescla ?? "#4a2a1e"} transform={`rotate(${g} ${x} ${y})`} />)}
        </g>
      </g>
    </svg>
  );
}

const TONS = ["#f3b6c0", "#fff3d6", "#c79a72", "#d5e2a8", "#f3dfe3", "#f7e46b"];

/** Desenho do produto; as bolas ganham as cores dos sabores escolhidos. Sem escolha, mostra quantas bolas cabem. */
export function DesenhoProduto({ tipo, sabores, bolas: quantas = 1 }: { tipo: Desenho; sabores?: Cores[]; bolas?: number }) {
  const s: Cores[] = sabores?.length ? sabores : TONS.slice(0, Math.max(1, quantas)).map((cor) => ({ cor }));
  const bola = (cx: number, cy: number, r: number, c: Cores, k: number) => (
    <g key={k}>
      <circle cx={cx} cy={cy} r={r} fill={c.cor} stroke="#2b1610" strokeOpacity=".16" strokeWidth="1.5" />
      <path d={`M${cx - r * 0.6} ${cy - r * 0.25} q ${r * 0.5} -${r * 0.65} ${r * 1.1} -${r * 0.2}`} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" />
      {c.pedacos && [[-.5, .1, 20], [-.1, -.35, -40], [.35, .05, 60], [0, .35, 10], [.5, -.35, -20]].map(([x, y, g]) => <rect key={x} x={cx + r * x! - 2.5} y={cy + r * y! - 1.2} width="5" height="2.4" rx=".8" fill={c.cor_mescla ?? "#4a2a1e"} transform={`rotate(${g} ${cx + r * x!} ${cy + r * y!})`} />)}
      {c.cor_mescla && !c.pedacos && <path d={`M${cx - r * 0.7} ${cy + 3} q ${r * 0.35} -9 ${r * 0.7} 0 t ${r * 0.7} 0`} fill="none" stroke={c.cor_mescla} strokeWidth="4" strokeLinecap="round" />}
    </g>
  );
  // posição das bolas conforme a quantidade
  const lugares: [number, number][][] = [
    [[60, 56]], [[43, 60], [77, 60]], [[42, 63], [78, 63], [60, 38]],
    [[42, 65], [78, 65], [46, 38], [76, 38]], [[36, 66], [60, 66], [84, 66], [48, 42], [73, 42]],
    [[36, 66], [60, 66], [84, 66], [48, 43], [73, 43], [60, 24]],
  ];
  const r = s.length === 1 ? 29 : s.length <= 4 ? 23 : 18;
  const bolas = lugares[Math.min(s.length, 6) - 1]!.map(([x, y], k) => bola(x, y, r, s[k]!, k));

  return (
    <svg viewBox="0 0 120 130" aria-hidden="true">
      {tipo === "copo" && (<>
        {bolas}
        <path d="M20 68h80l-9 50a7 7 0 0 1-7 6H36a7 7 0 0 1-7-6z" fill="#55281a" />
        <path d="M23.5 87h73l-3.2 18H26.7z" fill="#8bd9f5" />
        <rect x="16" y="63" width="88" height="9" rx="4.5" fill="#37140b" />
      </>)}
      {tipo === "casquinha" && (<>
        {bolas}
        <path d="M32 74h56L63 125a3.5 3.5 0 0 1-6 0z" fill="#e2a65a" />
        <path d="M44 74l24 40M62 74l13 23M76 74l-24 40M58 74L45 97" stroke="#a9692b" strokeWidth="2.5" />
        <rect x="27" y="69" width="66" height="10" rx="5" fill="#c9873f" />
      </>)}
      {tipo === "pote" && (<>
        <path d="M17 46h86l-6 72a7 7 0 0 1-7 6H30a7 7 0 0 1-7-6z" fill="#fff" stroke="#2b1610" strokeOpacity=".25" strokeWidth="2" />
        <clipPath id={`pote-${s.map((c) => c.cor.slice(1)).join("")}`}><path d="M21 60h78l-4.5 54H25.5z" /></clipPath>
        <g clipPath={`url(#pote-${s.map((c) => c.cor.slice(1)).join("")})`}>
          {s.map((c, k) => (
            <g key={k}>
              <rect x="15" y={60 + (54 / s.length) * k} width="90" height={54 / s.length + 1} fill={c.cor} />
              {c.cor_mescla && <path d={`M20 ${64 + (54 / s.length) * k + 27 / s.length - 4} q 10 -8 20 0 t 20 0 t 20 0 t 20 0`} fill="none" stroke={c.cor_mescla} strokeWidth="4" />}
            </g>
          ))}
        </g>
        <rect x="11" y="32" width="98" height="17" rx="6" fill="#55281a" />
      </>)}
      {tipo === "picole" && (<>
        <rect x="53" y="88" width="14" height="38" rx="7" fill="#d9b382" />
        <path d="M30 40a30 30 0 0 1 60 0v50a7 7 0 0 1-7 7H37a7 7 0 0 1-7-7z" fill={sabores?.length ? s[0]!.cor : "#7a4a32"} />
        <path d="M46 38v38M74 38v38" stroke="#fff" strokeOpacity=".3" strokeWidth="6" strokeLinecap="round" />
      </>)}
      {tipo === "milkshake" && (<>
        <path d="M66 6l12-3M66 6l-6 50" stroke="#55281a" strokeWidth="6" strokeLinecap="round" fill="none" />
        <circle cx="46" cy="40" r="14" fill="#fff" stroke="#2b1610" strokeOpacity=".2" /><circle cx="70" cy="40" r="15" fill="#fff" stroke="#2b1610" strokeOpacity=".2" />
        <path d="M30 48h60l-8 70a7 7 0 0 1-7 6H45a7 7 0 0 1-7-6z" fill={s[0]!.cor} stroke="#2b1610" strokeOpacity=".2" strokeWidth="2" />
        <path d="M42 60l5 50" stroke="#fff" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" />
      </>)}
      {tipo === "bebida" && (<>
        <path d="M50 8h20v14c0 8 12 12 12 26v69a7 7 0 0 1-7 7H45a7 7 0 0 1-7-7V48c0-14 12-18 12-26z" fill="#cfe9f2" stroke="#2b1610" strokeOpacity=".22" strokeWidth="2" />
        <rect x="47" y="4" width="26" height="11" rx="3" fill="#55281a" /><rect x="38" y="62" width="44" height="28" fill="#8bd9f5" />
      </>)}
    </svg>
  );
}

const ACAI: Cores[] = [{ cor: "#4c2348" }];

/** Foto do produto; sem foto, o desenho. */
export function Figura({ produto: p }: { produto: Pick<Produto, "nome" | "imagem_id" | "desenho" | "max_sabores"> }) {
  return p.imagem_id
    ? <img src={`/foto/${p.imagem_id}`} alt="" width={300} height={300} loading="lazy" />
    : <DesenhoProduto tipo={p.desenho} bolas={p.max_sabores} sabores={/açaí/i.test(p.nome) ? ACAI : undefined} />;
}

export function Marca({ tamanho = 64 }: { tamanho?: number }) {
  return <img src="/logo.png" alt="" width={tamanho} height={tamanho} />;
}
