import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { Cuba, Figura } from "@/components/desenhos";
import { listarCategorias, listarProdutos, listarSabores } from "@/lib/cardapio";
import { reais } from "@/lib/dinheiro";
import { exigirDono } from "@/lib/sessao";

export const metadata: Metadata = { title: "Cardápio" };

export default async function Cardapio({ searchParams }: { searchParams: Promise<{ salvo?: string; apagado?: string }> }) {
  await exigirDono();
  const [{ salvo, apagado }, categorias, produtos, sabores] = await Promise.all([searchParams, listarCategorias(), listarProdutos(), listarSabores()]);
  return (
    <>
      {(salvo || apagado) && <p className="aviso certo" role="status">{salvo ? "Salvo. O site já está atualizado." : "Apagado do cardápio."}</p>}
      <div className="cabeca"><h1>Produtos</h1><Link href="/painel/cardapio/produto/novo" className="botao"><Plus aria-hidden /> Novo produto</Link></div>
      <p>Toque no produto para mudar o preço, a foto ou o nome.</p>
      {categorias.map((c) => (
        <section key={c.id} className="caixa">
          <h2>{c.nome}</h2>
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
      <div className="cabeca" id="sabores"><h1>Sabores</h1><Link href="/painel/cardapio/sabor/novo" className="botao"><Plus aria-hidden /> Novo sabor</Link></div>
      <section className="caixa"><ul className="linhas">
        {sabores.map((s, i) => (
          <li key={s.id}>
            <Link href={`/painel/cardapio/sabor/${s.id}`}>
              <span className="amostra"><Cuba {...s} variacao={i} /></span><strong>{s.nome}</strong><ChevronRight aria-hidden />
            </Link>
          </li>
        ))}
      </ul></section>
    </>
  );
}
