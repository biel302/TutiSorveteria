"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Plus, ShoppingBag, X } from "lucide-react";
import type { Categoria, Produto, Sabor } from "@/lib/cardapio";
import { semQuebra } from "@/lib/sem-quebra";
import { reais } from "@/lib/dinheiro";
import { nomeCurto } from "@/lib/nome-curto";
import { MAXIMO_POR_ITEM } from "@/lib/sacola-tipos";
import { Cuba, DesenhoProduto, Figura } from "../desenhos";
import { Quantidade } from "./quantidade";
import { sacola, useSacola, useUltimoPedido } from "./sacola-guardada";

type Aberto = { produto: Produto; sabor?: Sabor } | { produto?: undefined; sabor: Sabor };

/** Picolés têm foto comprida; grupos pequenos ganham cartões largos para não sobrar buraco. */
function formato(produtos: Produto[]): "tiras" | "largos" | "cartoes" {
  if (produtos.every((p) => p.desenho === "picole")) return "tiras";
  return produtos.length <= 2 ? "largos" : "cartoes";
}

export function Vitrine({ sabores, produtos, categorias }: { sabores: Sabor[]; produtos: Produto[]; categorias: Categoria[] }) {
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const [aviso, setAviso] = useState("");
  const itens = useSacola();
  const ultimo = useUltimoPedido();
  const quantos = itens.reduce((s, i) => s + i.quantidade, 0);
  const total = itens.reduce((s, i) => s + i.quantidade * (produtos.find((p) => p.id === i.produtoId)?.preco ?? 0), 0);
  const comSabor = produtos.filter((p) => p.max_sabores > 0 && p.estoque !== 0);
  const temSabores = sabores.length > 0 && comSabor.length > 0;
  const partes = categorias
    .map((c) => ({ ...c, produtos: produtos.filter((p) => p.categoria_id === c.id) }))
    .filter((c) => c.produtos.length);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(""), 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  return (
    <>
      <div className="lista">
      <Partes links={[...(temSabores ? [{ id: "sabores", nome: "Sabores" }] : []), ...partes.map((c) => ({ id: `c${c.id}`, nome: c.nome }))]}>
        {quantos > 0 && <Link href="/sacola" className="ver-sacola"><ShoppingBag aria-hidden /> Ver sacola <span key={quantos} className="quantos">{quantos}</span> <span className="preco">{reais(total)}</span></Link>}
      </Partes>
      <main id="cardapio" className="cardapio">
        {ultimo && <Link href={`/pedido/${ultimo}`} className="ultimo-pedido">Ver como está o meu último pedido</Link>}

        {temSabores && (
          <section id="sabores" className="vitrine" aria-labelledby="t-sabores">
            <h2 id="t-sabores">Sabores de hoje</h2>
            <p>Toque em um sabor para montar o seu copo.</p>
            <ul className="cubas">
              {sabores.map((s, i) => (
                <li key={s.id}>
                  <button type="button" onClick={() => setAberto({ sabor: s })} disabled={!s.disponivel}>
                    <Cuba {...s} variacao={i} />
                    <span className="plaquinha">{s.nome}{!s.disponivel && <small>Acabou</small>}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {partes.map((c) => (
          <section key={c.id} id={`c${c.id}`} aria-labelledby={`t${c.id}`}>
            <h2 id={`t${c.id}`}>{c.nome}</h2>
            <ul className={formato(c.produtos)}>
              {c.produtos.map((p) => {
                const indice = itens.findIndex((i) => i.produtoId === p.id);
                const naSacola = p.max_sabores === 0 ? itens[indice]?.quantidade : undefined;
                const curto = nomeCurto(p.nome, c.nome);
                return (
                  <li key={p.id} className={p.estoque === 0 ? "produto acabou" : "produto"}>
                    <span className="figura"><Figura produto={p} /></span>
                    <div className="dados">
                      <h3><button type="button" onClick={() => setAberto({ produto: p })} disabled={p.estoque === 0} aria-label={p.nome}>{curto}</button></h3>
                      {p.descricao && <p>{semQuebra(p.descricao)}</p>}
                      <b className="preco">{reais(p.preco)}</b>
                    </div>
                    <div className="agir">
                      {p.estoque === 0 ? <span className="sem">Acabou por hoje</span>
                        : naSacola ? <Quantidade valor={naSacola} mudar={(n) => sacola.mudar(indice, n)} nome={p.nome} maximo={Math.min(MAXIMO_POR_ITEM, p.estoque ?? MAXIMO_POR_ITEM)} permiteRetirar />
                        : p.max_sabores > 0 ? <button type="button" className="adicionar montar" onClick={() => setAberto({ produto: p })} aria-label={`Montar ${p.nome}`}>Montar</button>
                        : <button type="button" className="adicionar" onClick={() => { sacola.adicionar({ produtoId: p.id, sabores: [], quantidade: 1 }); setAviso(`${p.nome} foi para a sacola`); }} aria-label={`Adicionar ${p.nome}`}><Plus aria-hidden /> Adicionar</button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </main>
      </div>

      <div className={quantos ? "barra-sacola" : "barra-sacola vazia"}>
        <p role="status" className={aviso ? "foi" : "foi some"}>{aviso && <><Check aria-hidden /> {aviso}</>}</p>
        {quantos > 0 && (
          <Link href="/sacola" className="botao grande">
            <ShoppingBag aria-hidden /> Ver sacola <span key={quantos} className="quantos">{quantos}</span> <span className="preco">{reais(total)}</span>
          </Link>
        )}
      </div>

      {aberto && (
        <Janela fechar={() => setAberto(null)} titulo={aberto.produto ? aberto.produto.nome : aberto.sabor.nome}>
          {aberto.produto ? (
            <Escolher
              produto={aberto.produto}
              sabores={sabores.filter((s) => s.disponivel)}
              inicial={aberto.sabor}
              pronto={() => { setAviso(`${aberto.produto.nome} foi para a sacola`); setAberto(null); }}
            />
          ) : (
            <>
              <p>{aberto.sabor.descricao}</p>
              <h3>Como você quer?</h3>
              <ul className="tamanhos">
                {comSabor.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setAberto({ produto: p, sabor: aberto.sabor })}>
                      <span className="mini"><DesenhoProduto tipo={p.desenho} sabores={[aberto.sabor]} /></span>
                      <strong>{p.nome}</strong> <b className="preco">{reais(p.preco)}</b>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Janela>
      )}
    </>
  );
}

/** Atalhos do cardápio. No celular, todos à vista no começo; depois, uma faixa que acompanha a rolagem e marca onde a pessoa está. */
function Partes({ links, children }: { links: { id: string; nome: string }[]; children: React.ReactNode }) {
  const nav = useRef<HTMLElement>(null);
  const indice = useRef<HTMLElement>(null);
  const [atual, setAtual] = useState("");
  const [comFaixa, setComFaixa] = useState(false);
  const ids = links.map((l) => l.id).join();
  useEffect(() => {
    const olhar = () => {
      // Enquanto os atalhos do começo estão à vista, a faixa repetiria a mesma coisa.
      setComFaixa((indice.current?.getBoundingClientRect().bottom ?? 0) <= 0);
      const partes = ids.split(",").flatMap((id) => document.getElementById(id) ?? []);
      const ultima = partes.at(-1);
      // No fim da lista a última parte pode ser curta demais para chegar ao alto da tela.
      const noFim = ultima && ultima.getBoundingClientRect().bottom < innerHeight * .75;
      setAtual((noFim ? ultima : partes.filter((e) => e.getBoundingClientRect().top < innerHeight * .3).at(-1))?.id ?? "");
    };
    olhar();
    addEventListener("scroll", olhar, { passive: true });
    return () => removeEventListener("scroll", olhar);
  }, [ids]);
  useEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (link) nav.current!.scrollTo({ left: link.offsetLeft - (nav.current!.clientWidth - link.offsetWidth) / 2, behavior: "smooth" });
  }, [atual]);
  return (
    <>
      <nav ref={indice} className="indice" aria-label="Partes do cardápio">{links.map((l) => <a key={l.id} href={`#${l.id}`}>{l.nome}</a>)}</nav>
      <nav className={atual && comFaixa ? "partes" : "partes no-topo"} aria-label="Onde você está no cardápio" ref={nav}>
        <div>{links.map((l) => <a key={l.id} href={`#${l.id}`} aria-current={l.id === atual ? "true" : undefined}>{l.nome}</a>)}{children}</div>
      </nav>
    </>
  );
}

function Janela({ titulo, fechar, children }: { titulo: string; fechar: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="janela" onClose={fechar} onClick={(e) => e.target === e.currentTarget && fechar()} aria-labelledby="titulo-janela">
      <div>
        <header>
          <h2 id="titulo-janela">{titulo}</h2>
          <button type="button" onClick={fechar} className="fechar"><X aria-hidden /> Fechar</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function Escolher({ produto, sabores, inicial, pronto }: { produto: Produto; sabores: Sabor[]; inicial?: Sabor; pronto: () => void }) {
  const [escolhidos, setEscolhidos] = useState<Sabor[]>(inicial ? [inicial] : []);
  const [quantidade, setQuantidade] = useState(1);
  const max = produto.max_sabores;
  const cheio = escolhidos.length >= max;

  function tocar(s: Sabor) {
    if (escolhidos.includes(s)) setEscolhidos(escolhidos.filter((x) => x !== s));
    else if (max === 1) setEscolhidos([s]);
    else if (!cheio) setEscolhidos([...escolhidos, s]);
  }

  return (
    <>
      <div className={max ? "montagem" : "montagem foto"}>
        {max === 0 ? <Figura produto={produto} /> : <DesenhoProduto tipo={produto.desenho} sabores={escolhidos} bolas={max} contorno={!escolhidos.length} />}
        <p>{max === 0 ? produto.descricao : escolhidos.length ? <b>{escolhidos.map((s) => s.nome).join(" e ")}</b> : "Toque nos sabores e veja como fica."}</p>
      </div>
      {max > 0 && (
        <fieldset className="sabores">
          <legend>
            {max === 1 ? "Escolha 1 sabor" : `Escolha até ${max} sabores`}
            {max > 1 && <small aria-live="polite">{cheio ? "Completo. Para trocar, toque em um escolhido." : `${escolhidos.length} de ${max}`}</small>}
          </legend>
          {sabores.map((s) => {
            const marcado = escolhidos.includes(s);
            return (
              <label key={s.id} className={marcado ? "marcado" : cheio && max > 1 ? "travado" : undefined}>
                <input type="checkbox" checked={marcado} disabled={!marcado && cheio && max > 1} onChange={() => tocar(s)} />
                <Cuba {...s} variacao={s.id} />
                <span>{s.nome}</span>
                {marcado && <Check aria-hidden className="visto" />}
              </label>
            );
          })}
        </fieldset>
      )}
      <footer>
        <Quantidade valor={quantidade} mudar={setQuantidade} nome={produto.nome} maximo={Math.min(MAXIMO_POR_ITEM, produto.estoque ?? MAXIMO_POR_ITEM)} />
        <button
          type="button"
          className="botao grande"
          disabled={max > 0 && !escolhidos.length}
          onClick={() => { sacola.adicionar({ produtoId: produto.id, sabores: escolhidos.map((s) => s.id), quantidade }); pronto(); }}
        >
          {max > 0 && !escolhidos.length ? "Escolha o sabor" : <>Adicionar <span className="preco">{reais(produto.preco * quantidade)}</span></>}
        </button>
      </footer>
    </>
  );
}
