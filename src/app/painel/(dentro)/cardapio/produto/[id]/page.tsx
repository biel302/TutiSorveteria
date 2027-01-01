import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { apagarProduto, salvarProduto } from "../../../../acoes";
import { Figura } from "@/components/desenhos";
import { Acao } from "@/components/painel/acao";
import { CampoFoto } from "@/components/painel/campo-foto";
import { Formulario } from "@/components/painel/formulario";
import { listarProdutos } from "@/lib/cardapio";
import { paraCampo } from "@/lib/dinheiro";
import { LINHAS, NOME_LINHA } from "@/lib/linhas";
import { exigirDono } from "@/lib/sessao";

export const metadata: Metadata = { title: "Produto" };

export default async function PaginaProduto({ params }: { params: Promise<{ id: string }> }) {
  await exigirDono();
  const { id } = await params;
  const p = (await listarProdutos()).find((x) => String(x.id) === id);
  if (!p && id !== "novo") notFound();
  return (
    <>
      <Link href="/painel/cardapio" className="botao claro voltar"><ArrowLeft aria-hidden /> Voltar ao cardápio</Link>
      <h1>{p ? p.nome : "Novo produto"}</h1>
      <Formulario acao={salvarProduto} botao="Salvar produto">
        {p && <input type="hidden" name="id" value={p.id} />}
        <label className="campo"><span>O que é?</span>
          <select name="linha" defaultValue={p?.linha ?? ""} required><option value="" disabled>Escolha</option>{LINHAS.map((l) => <option key={l} value={l}>{NOME_LINHA[l].singular}</option>)}</select>
        </label>
        <label className="campo"><span>Nome</span><input name="nome" defaultValue={p?.nome} required maxLength={60} /></label>
        <label className="campo"><span>Preço em reais</span><input name="preco" defaultValue={p && paraCampo(p.preco)} required inputMode="decimal" placeholder="19,50" /></label>
        <label className="marcar"><input type="checkbox" name="controla" defaultChecked={p ? p.estoque !== null : true} /> Contar quantos tenho</label>
        {p && p.estoque !== null
          ? <p>Agora tem {p.estoque}. Para mudar, use a tela <Link href="/painel/estoque">Estoque</Link>.</p>
          : <label className="campo"><span>Quantos tenho agora</span><input name="estoque" inputMode="numeric" /><small>Só vale se “Contar quantos tenho” estiver marcado. Quando chega a zero, o site para de vender.</small></label>}
        <label className="marcar"><input type="checkbox" name="ativo" defaultChecked={p?.ativo ?? true} /> Mostrar no site</label>
        <CampoFoto atual={p?.imagem_id ?? null} desenho={p && <Figura produto={p} />} />
        <label className="campo"><span>Descrição curta</span><input name="descricao" defaultValue={p?.descricao} maxLength={120} /><small>Exemplo: Sergel, 2 litros. Contém leite e glúten.</small></label>
      </Formulario>
      {p && <Acao className="botao claro perigo-leve" acao={apagarProduto.bind(null, p.id)} pergunta={`Apagar ${p.nome} para sempre? Se for só por um tempo, prefira desmarcar “Mostrar no site”.`} confirmar="Sim, apagar">Apagar produto</Acao>}
    </>
  );
}
