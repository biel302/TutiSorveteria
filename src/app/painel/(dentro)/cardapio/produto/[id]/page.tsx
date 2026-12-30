import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { apagarProduto, salvarProduto } from "../../../../acoes";
import { Figura } from "@/components/desenhos";
import { Acao } from "@/components/painel/acao";
import { CampoFoto } from "@/components/painel/campo-foto";
import { Formulario } from "@/components/painel/formulario";
import { DESENHOS, listarCategorias, listarProdutos } from "@/lib/cardapio";
import { paraCampo } from "@/lib/dinheiro";
import { exigirDono } from "@/lib/sessao";

export const metadata: Metadata = { title: "Produto" };
const NOME_DESENHO = { copo: "Copo", casquinha: "Casquinha", pote: "Pote", picole: "Picolé", milkshake: "Milk-shake", bebida: "Garrafa" };

export default async function PaginaProduto({ params }: { params: Promise<{ id: string }> }) {
  await exigirDono();
  const { id } = await params;
  const [categorias, produtos] = await Promise.all([listarCategorias(), listarProdutos()]);
  const p = produtos.find((x) => String(x.id) === id);
  if (!p && id !== "novo") notFound();
  return (
    <>
      <Link href="/painel/cardapio" className="botao claro voltar"><ArrowLeft aria-hidden /> Voltar ao cardápio</Link>
      <h1>{p ? p.nome : "Novo produto"}</h1>
      <Formulario acao={salvarProduto} botao="Salvar produto">
        {p && <input type="hidden" name="id" value={p.id} />}
        <label className="campo"><span>Nome</span><input name="nome" defaultValue={p?.nome} required maxLength={60} /></label>
        <label className="campo"><span>Preço em reais</span><input name="preco" defaultValue={p && paraCampo(p.preco)} required inputMode="decimal" placeholder="19,50" /></label>
        <CampoFoto atual={p?.imagem_id ?? null} desenho={p && <Figura produto={p} />} />
        <label className="campo"><span>Descrição curta</span><input name="descricao" defaultValue={p?.descricao} maxLength={120} /><small>Exemplo: 2 bolas, cerca de 150 g.</small></label>
        <label className="campo"><span>Quantos sabores o cliente escolhe?</span>
          <select name="max_sabores" defaultValue={p?.max_sabores ?? 0}><option value="0">Nenhum, já vem pronto</option>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n === 1 ? "1 sabor" : `Até ${n} sabores`}</option>)}</select>
        </label>
        <label className="campo"><span>Parte do cardápio</span>
          <select name="categoria_id" defaultValue={p?.categoria_id ?? categorias[0]?.id}>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
        </label>
        <label className="marcar"><input type="checkbox" name="controla" defaultChecked={p ? p.estoque !== null : false} /> Contar quantos tenho</label>
        {p && p.estoque !== null
          ? <p>Agora tem {p.estoque}. Para mudar, use a tela <Link href="/painel/estoque">Estoque</Link>.</p>
          : <label className="campo"><span>Quantos tenho agora</span><input name="estoque" inputMode="numeric" /><small>Só vale se “Contar quantos tenho” estiver marcado. Quando chega a zero, o site para de vender.</small></label>}
        <label className="marcar"><input type="checkbox" name="ativo" defaultChecked={p?.ativo ?? true} /> Mostrar no site</label>
        <details className="mais-opcoes">
          <summary>Mais opções</summary>
        <label className="campo"><span>Criar uma parte nova do cardápio</span><input name="nova_categoria" maxLength={40} /><small>Exemplo: Bolos. Deixe vazio se não precisar.</small></label>
        <label className="campo"><span>Desenho, quando não tem foto</span>
          <select name="desenho" defaultValue={p?.desenho}>{DESENHOS.map((d) => <option key={d} value={d}>{NOME_DESENHO[d]}</option>)}</select>
        </label>
        </details>
      </Formulario>
      {p && <Acao className="botao claro perigo-leve" acao={apagarProduto.bind(null, p.id)} pergunta={`Apagar ${p.nome} para sempre? Se for só por um tempo, prefira desmarcar “Mostrar no site”.`} confirmar="Sim, apagar">Apagar produto</Acao>}
    </>
  );
}
