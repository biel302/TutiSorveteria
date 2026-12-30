import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { apagarSabor, salvarSabor } from "../../../../acoes";
import { Acao } from "@/components/painel/acao";
import { CamposCor } from "@/components/painel/campos-cor";
import { Formulario } from "@/components/painel/formulario";
import { listarSabores } from "@/lib/cardapio";
import { exigirDono } from "@/lib/sessao";

export const metadata: Metadata = { title: "Sabor" };

export default async function PaginaSabor({ params }: { params: Promise<{ id: string }> }) {
  await exigirDono();
  const { id } = await params;
  const s = (await listarSabores()).find((x) => String(x.id) === id);
  if (!s && id !== "novo") notFound();
  return (
    <>
      <Link href="/painel/cardapio" className="botao claro voltar"><ArrowLeft aria-hidden /> Voltar ao cardápio</Link>
      <h1>{s ? s.nome : "Novo sabor"}</h1>
      <Formulario acao={salvarSabor} botao="Salvar sabor">
        {s && <input type="hidden" name="id" value={s.id} />}
        <label className="campo"><span>Nome</span><input name="nome" defaultValue={s?.nome} required maxLength={40} /></label>
        <label className="campo"><span>Descrição curta</span><input name="descricao" defaultValue={s?.descricao} maxLength={120} /><small>Bom lugar para avisar: “sem leite”, “contém castanhas”.</small></label>
        <CamposCor cor={s?.cor ?? "#e8546b"} mescla={s?.cor_mescla ?? null} pedacos={s?.pedacos ?? false} />
      </Formulario>
      {s && <Acao className="botao claro perigo-leve" acao={apagarSabor.bind(null, s.id)} pergunta={`Apagar ${s.nome} para sempre? Se só acabou hoje, use a tela Estoque.`} confirmar="Sim, apagar">Apagar sabor</Acao>}
    </>
  );
}
