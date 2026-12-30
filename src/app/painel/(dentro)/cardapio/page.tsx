import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { AvisoAoAbrir } from "@/components/painel/faixa-aviso";
import { Cuba, Figura } from "@/components/desenhos";
import { Partes } from "@/components/painel/partes";
import { listarCategorias, listarProdutos, listarSabores } from "@/lib/cardapio";
import { reais } from "@/lib/dinheiro";
import { exigirDono } from "@/lib/sessao";

export const metadata: Metadata = { title: "Cardápio" };

const PARTES = { produtos: "Produtos", sabores: "Sabores" };

export default async function Cardapio({ searchParams }: { searchParams: Promise<{ parte?: string; salvo?: string; apagado?: string }> }) {
  await exigirDono();
  const [{ parte, salvo, apagado }, categorias, produtos, sabores] = await Promise.all([searchParams, listarCategorias(), listarProdutos(), listarSabores()]);
  const aqui = parte === "sabores" ? parte : "produtos";
  return (
    <>
      {(salvo || apagado) && <AvisoAoAbrir texto={salvo ? "Salvo. O site já está atualizado." : "Apagado do cardápio."} />}
      <div className="cabeca"><h1>Cardápio</h1><Partes tela="/painel/cardapio" partes={PARTES} aqui={aqui} /></div>
      {aqui === "produtos" && <>
      <div className="cabeca"><h2>Produtos</h2><Link href="/painel/cardapio/produto/novo" className="botao"><Plus aria-hidden /> Novo produto</Link></div>
      <p>Toque no produto para mudar o preço, a foto ou o nome.</p>
      {categorias.map((c) => (
        <section key={c.id} className="caixa">
          <h3>{c.nome}</h3>
          <ul className="linhas">
            {produtos.filter((p) => p.categoria_id === c.id).map((p) => (
              <li key={p.id}>
                <Link href={`/painel/cardapio/produto/${p.id}`}>
                  <span className="amostra"><Figura produto={p} /></span>
                  <span><strong>{p.nome}</strong>{!p.ativo && <small className="pouco">Escondido do site</small>}</span>
                  <b>{reais(p.preco)}</b><ChevronRight aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      </>}
      {aqui === "sabores" && <>
      <div className="cabeca"><h2>Sabores</h2><Link href="/painel/cardapio/sabor/novo" className="botao"><Plus aria-hidden /> Novo sabor</Link></div>
      <section className="caixa"><ul className="linhas">
        {sabores.map((s, i) => (
          <li key={s.id}>
            <Link href={`/painel/cardapio/sabor/${s.id}`}>
              <span className="amostra"><Cuba {...s} variacao={i} /></span><strong>{s.nome}</strong><ChevronRight aria-hidden />
            </Link>
          </li>
        ))}
      </ul></section>
      </>}
    </>
  );
}
