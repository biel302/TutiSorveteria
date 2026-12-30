"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ShoppingBag, X } from "lucide-react";
import type { Categoria, Produto, Sabor } from "@/lib/cardapio";
import { reais } from "@/lib/dinheiro";
import { MAXIMO_POR_ITEM } from "@/lib/sacola-tipos";
import { Cuba, DesenhoProduto } from "../desenhos";
import { Quantidade } from "./quantidade";
import { sacola, useSacola, useUltimoPedido } from "./sacola-guardada";

type Aberto = { produto: Produto; sabor?: Sabor } | { produto?: undefined; sabor: Sabor };

export function Vitrine({ sabores, produtos, categorias }: { sabores: Sabor[]; produtos: Produto[]; categorias: Categoria[] }) {
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const [aviso, setAviso] = useState("");
  const itens = useSacola();
  const ultimo = useUltimoPedido();
  const quantos = itens.reduce((s, i) => s + i.quantidade, 0);
  const total = itens.reduce((s, i) => s + i.quantidade * (produtos.find((p) => p.id === i.produtoId)?.preco ?? 0), 0);
  const comSabor = produtos.filter((p) => p.max_sabores > 0 && p.estoque !== 0);

  return (
    <>
      <section className="vitrine" aria-labelledby="sabores">
        <h1 id="sabores">Hoje na vitrine</h1>
        <p>Toque no sabor que deu vontade.</p>
        <ul className="cubas">
          {sabores.map((s, i) => (
            <li key={s.id}>
              <button type="button" onClick={() => setAberto({ sabor: s })} disabled={!s.disponivel}>
                <Cuba cor={s.cor} cor_mescla={s.cor_mescla} variacao={i} />
                <span className="plaquinha">{s.nome}{!s.disponivel && <small>Acabou</small>}</span>
              </button>
            </li>
          ))}
        </ul>
        {!sabores.length && <p>Os sabores de hoje ainda não foram colocados na vitrine.</p>}
      </section>

      {ultimo && <Link href={`/pedido/${ultimo}`} className="ultimo-pedido">Ver como está o meu último pedido</Link>}

      <main className="cardapio" id="cardapio">
        {categorias.map((c) => {
          const daqui = produtos.filter((p) => p.categoria_id === c.id);
          if (!daqui.length) return null;
          return (
            <section key={c.id} aria-labelledby={`c${c.id}`}>
              <h2 id={`c${c.id}`}>{c.nome}</h2>
              <ul>
                {daqui.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="produto" onClick={() => setAberto({ produto: p })} disabled={p.estoque === 0}>
                      <span className="figura"><Figura produto={p} /></span>
                      <span className="dados">
                        <strong>{p.nome}</strong>
                        <span>{p.descricao}</span>
                        <b>{p.estoque === 0 ? "Acabou por hoje" : reais(p.preco)}</b>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>

      <p className="so-leitor" role="status">{aviso}</p>
      {quantos > 0 && (
        <div className="barra-sacola">
          <Link href="/sacola" className="botao">
            <ShoppingBag aria-hidden /> Ver sacola ({quantos}) <span>{reais(total)}</span>
          </Link>
        </div>
      )}

      {aberto && (
        <Janela fechar={() => setAberto(null)} titulo={aberto.produto ? aberto.produto.nome : aberto.sabor.nome}>
          {aberto.produto ? (
            <Escolher
              produto={aberto.produto}
              sabores={sabores.filter((s) => s.disponivel)}
              inicial={aberto.sabor}
              pronto={() => { setAviso(`${aberto.produto.nome} está na sacola.`); setAberto(null); }}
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
                      <strong>{p.nome}</strong> <b>{reais(p.preco)}</b>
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

function Figura({ produto }: { produto: Produto }) {
  return produto.imagem_id
    ? <img src={`/foto/${produto.imagem_id}`} alt="" width={300} height={300} loading="lazy" />
    : <DesenhoProduto tipo={produto.desenho} bolas={produto.max_sabores} />;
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
      <div className="montagem">
        {produto.imagem_id && max === 0 ? <Figura produto={produto} /> : <DesenhoProduto tipo={produto.desenho} sabores={escolhidos} />}
        <p>{produto.descricao}</p>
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
                <Cuba cor={s.cor} cor_mescla={s.cor_mescla} variacao={s.id} />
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
          className="botao"
          disabled={max > 0 && !escolhidos.length}
          onClick={() => { sacola.adicionar({ produtoId: produto.id, sabores: escolhidos.map((s) => s.id), quantidade }); pronto(); }}
        >
          {max > 0 && !escolhidos.length ? "Escolha o sabor" : <>Pôr na sacola <span>{reais(produto.preco * quantidade)}</span></>}
        </button>
      </footer>
    </>
  );
}
