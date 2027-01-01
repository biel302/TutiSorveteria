import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { AvisoAoAbrir } from "@/components/painel/faixa-aviso";
import { Figura } from "@/components/desenhos";
import { listarProdutos } from "@/lib/cardapio";
import { reais } from "@/lib/dinheiro";
import { LINHAS, NOME_LINHA } from "@/lib/linhas";
import { exigirDono } from "@/lib/sessao";

export const metadata: Metadata = { title: "Cardápio" };

export default async function Cardapio({ searchParams }: { searchParams: Promise<{ salvo?: string; era?: string; apagado?: string }> }) {
  await exigirDono();
  const [{ salvo, era, apagado }, produtos] = await Promise.all([searchParams, listarProdutos()]);
  const mudado = produtos.find((p) => String(p.id) === salvo);
  return (
    <>
      {(salvo || apagado) && <AvisoAoAbrir alvo={mudado && `produto-${mudado.id}`} texto={salvo ? `Salvo.${mudado ? ` ${mudado.nome}: ${Number(era) ? `era ${reais(Number(era))}, agora ` : ""}${reais(mudado.preco)}${mudado.ativo ? "" : ", escondido do site"}.` : ""}` : "Apagado do cardápio."} />}
      <div className="cabeca"><h1>Cardápio</h1><Link href="/painel/cardapio/produto/novo" className="botao"><Plus aria-hidden /> Novo produto</Link></div>
      <p>Toque no produto para mudar o preço, a foto ou o nome, ou para esconder do site.</p>
      {LINHAS.map((l) => (
        <section key={l} className="caixa">
          <h2>{NOME_LINHA[l].plural}</h2>
          {!produtos.some((p) => p.linha === l) && <p className="vazio">Nada aqui ainda. Toque em “Novo produto”.</p>}
          <ul className="linhas">
            {produtos.filter((p) => p.linha === l).map((p) => (
              <li key={p.id} id={`produto-${p.id}`}>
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
    </>
  );
}
