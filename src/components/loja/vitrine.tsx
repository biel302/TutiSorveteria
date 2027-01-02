"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Plus, ShoppingBag, X } from "lucide-react";
import type { Produto } from "@/lib/cardapio";
import { LINHAS, NOME_LINHA, type Linha } from "@/lib/linhas";
import { semQuebra } from "@/lib/sem-quebra";
import { reais } from "@/lib/dinheiro";
import { nomeCurto } from "@/lib/nome-curto";
import { fazerConta, type Promocoes } from "@/lib/promocoes";
import { MAXIMO_POR_ITEM } from "@/lib/sacola-tipos";
import { corDoSabor, Figura } from "../desenhos";
import { Quantidade } from "./quantidade";
import { sacola, useSacola } from "./sacola-guardada";

const maximoDe = (p: Produto) => Math.min(MAXIMO_POR_ITEM, p.estoque ?? MAXIMO_POR_ITEM);

export function Vitrine({ produtos, campeoes, promocoes }: { produtos: Produto[]; /** Ids, do mais vendido ao menos. */ campeoes: number[]; promocoes: Promocoes }) {
  const [aberto, setAberto] = useState<Produto | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; voltar?: () => void } | null>(null);
  const itens = useSacola();
  const quantos = itens.reduce((s, i) => s + i.quantidade, 0);
  const total = fazerConta(itens.flatMap((i) => { const p = produtos.find((x) => x.id === i.produtoId); return p ? [{ linha: p.linha, preco: p.preco, quantidade: i.quantidade }] : []; }), 0, promocoes).subtotal;
  const partes = LINHAS.map((linha) => ({ linha, produtos: produtos.filter((p) => p.linha === linha).sort((a, b) => Number(campeoes.includes(b.id)) - Number(campeoes.includes(a.id))) })).filter((l) => l.produtos.length);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), aviso.voltar ? 10_000 : 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  function adicionar(p: Produto, quantidade: number) {
    sacola.adicionar({ produtoId: p.id, quantidade });
    setAviso({ texto: `${p.nome} foi para a sacola` });
  }

  function mudar(p: Produto, indice: number, quantidade: number) {
    const item = itens[indice]!;
    sacola.mudar(indice, quantidade);
    setAviso(quantidade < 1 ? { texto: `${p.nome} saiu da sacola`, voltar: () => { sacola.repor(indice, item); setAviso(null); } } : null);
  }

  return (
    <>
      <div className="lista">
        <Partes linhas={partes.map((l) => l.linha)}>
          {quantos > 0 && <Link href="/sacola" className="ver-sacola"><ShoppingBag aria-hidden /> Ver sacola <span key={quantos} className="quantos">{quantos}</span> <span className="preco">{reais(total)}</span></Link>}
        </Partes>
        <div id="cardapio" tabIndex={-1}>
          {partes.map(({ linha, produtos }) => (
            <section key={linha} id={linha} className={`camada ${linha}`} aria-labelledby={`t-${linha}`}>
              <div className="miolo">
                <h2 id={`t-${linha}`}>{NOME_LINHA[linha].plural}</h2>
                {linha === "picole" && promocoes.picoles_minimo && <p className="ganhe">Leve {promocoes.picoles_minimo} ou mais e ganhe {promocoes.picoles_desconto}% de desconto. Pode misturar os sabores.</p>}
                <ul className="produtos">
                  {produtos.map((p) => {
                    const indice = itens.findIndex((i) => i.produtoId === p.id);
                    return (
                      <li key={p.id} className={p.estoque === 0 ? "produto acabou" : "produto"} style={{ "--sabor": corDoSabor(p) } as React.CSSProperties}>
                        <span className="figura"><Figura produto={p} />{campeoes.includes(p.id) && p.estoque !== 0 && <span className="mais-pedido">Mais pedido</span>}</span>
                        <div className="dados">
                          <h3><button type="button" onClick={() => setAberto(p)} disabled={p.estoque === 0} aria-label={`${p.nome}, ver de perto`}>{nomeCurto(p.nome, NOME_LINHA[linha].plural)}</button></h3>
                          {p.descricao && <p>{semQuebra(p.descricao)}</p>}
                          <b className="preco">{reais(p.preco)}</b>
                        </div>
                        <Agir produto={p} naSacola={itens[indice]?.quantidade} mudar={(n) => mudar(p, indice, n)} adicionar={() => adicionar(p, 1)} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className={quantos ? "barra-sacola" : "barra-sacola vazia"}>
        <p role="status" className={aviso ? "foi" : "foi some"}>{aviso && <>{!aviso.voltar && <Check aria-hidden />} <span>{aviso.texto}</span>{aviso.voltar && <button type="button" onClick={aviso.voltar}>Pôr de volta</button>}</>}</p>
        {quantos > 0 && (
          <Link href="/sacola" className="botao grande">
            <ShoppingBag aria-hidden /> Ver sacola <span key={quantos} className="quantos">{quantos}</span> <span className="preco">{reais(total)}</span>
          </Link>
        )}
      </div>

      {aberto && <DePerto produto={aberto} fechar={() => setAberto(null)} adicionar={(n) => { adicionar(aberto, n); setAberto(null); }} />}
    </>
  );
}

/** "Adicionar" vira a quantidade, no mesmo lugar. Quem usa teclado ou leitor de tela não pode perder o foco nessa troca. */
function Agir({ produto: p, naSacola, mudar, adicionar }: { produto: Produto; naSacola?: number; mudar: (n: number) => void; adicionar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const tocou = useRef(false);
  useEffect(() => {
    if (tocou.current && document.activeElement === document.body) {
      [...caixa.current!.querySelectorAll<HTMLElement>("button:not(:disabled)")].at(-1)?.focus({ preventScroll: true });
      document.activeElement?.scrollIntoView({ block: "nearest" }); // a barra da sacola pode ter acabado de aparecer por cima
    }
    tocou.current = false;
  }, [naSacola]);
  return (
    <div className="agir" ref={caixa} onClickCapture={() => { tocou.current = true; }}>
      {p.estoque === 0 ? <span className="sem">Acabou por hoje</span>
        : naSacola ? <Quantidade valor={naSacola} mudar={mudar} nome={p.nome} maximo={maximoDe(p)} permiteRetirar />
        : <button type="button" className="adicionar" onClick={adicionar} aria-label={`Adicionar ${p.nome}`}><Plus aria-hidden /> Adicionar</button>}
    </div>
  );
}

/** Faixa com as três linhas. Acompanha a rolagem, marca onde a pessoa está e, no computador, leva à sacola. */
function Partes({ linhas, children }: { linhas: Linha[]; children: React.ReactNode }) {
  const [atual, setAtual] = useState<Linha>();
  const [aMostra, setAMostra] = useState(false);
  const chave = linhas.join();
  useEffect(() => {
    const olhar = () => {
      // No celular a faixa só entra, pelo alto da tela, quando as três portas já saíram: antes disso repetiria as portas e cobriria o título.
      const fim = (classe: string) => document.querySelector(classe)?.getBoundingClientRect().bottom ?? 0;
      setAMostra(fim(".portas") <= 0 && fim(".lista") > innerHeight * .3);
      setAtual((chave.split(",") as Linha[]).filter((l) => (document.getElementById(l)?.getBoundingClientRect().top ?? Infinity) < innerHeight * .3).at(-1));
    };
    olhar();
    addEventListener("scroll", olhar, { passive: true });
    return () => removeEventListener("scroll", olhar);
  }, [chave]);
  return (
    <nav className={aMostra ? "partes" : "partes guardada"} aria-label="Linhas de produtos">
      <div>{linhas.map((l) => <a key={l} href={`#${l}`} aria-current={l === atual ? "true" : undefined}><span className="longo">{NOME_LINHA[l].plural}</span><span className="curto" aria-hidden>{{ sorvete: "Sorvete", acai: "Açaí", picole: "Picolés" }[l]}</span></a>)}{children}</div>
    </nav>
  );
}

/** O produto grande, com a descrição inteira e a quantidade. */
function DePerto({ produto: p, fechar, adicionar }: { produto: Produto; fechar: () => void; adicionar: (quantidade: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [quantidade, setQuantidade] = useState(1);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="janela" onClose={fechar} onClick={(e) => e.target === e.currentTarget && fechar()} aria-labelledby="titulo-janela">
      <div style={{ "--sabor": corDoSabor(p) } as React.CSSProperties}>
        <header>
          <h2 id="titulo-janela">{p.nome}</h2>
          <button type="button" onClick={fechar} className="fechar"><X aria-hidden /> Fechar</button>
        </header>
        <div className="figura"><Figura produto={p} /></div>
        {p.descricao && <p>{p.descricao}</p>}
        <p className="preco">{reais(p.preco)}</p>
        <footer>
          <Quantidade valor={quantidade} mudar={setQuantidade} nome={p.nome} maximo={maximoDe(p)} comPalavra />
          <button type="button" className="botao grande" onClick={() => adicionar(quantidade)}>Adicionar <span className="preco">{reais(p.preco * quantidade)}</span></button>
        </footer>
      </div>
    </dialog>
  );
}
