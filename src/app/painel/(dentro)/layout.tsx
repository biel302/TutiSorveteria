import { pausarLoja } from "../acoes";
import { Atualizar } from "@/components/atualizar";
import { Marca } from "@/components/desenhos";
import { Acao } from "@/components/painel/acao";
import { Campainha } from "@/components/painel/campainha";
import { FaixaAviso } from "@/components/painel/faixa-aviso";
import { Menu } from "@/components/painel/menu";
import { lerLoja } from "@/lib/loja";
import { contarNovos } from "@/lib/pedidos";
import { exigirEquipe } from "@/lib/sessao";

export default async function Dentro({ children }: { children: React.ReactNode }) {
  const eu = await exigirEquipe();
  const [novos, { pausada }] = await Promise.all([contarNovos(), lerLoja()]);
  return (
    <>
      <header className="barra">
        <Marca tamanho={48} />
        <Menu dono={eu.dono} novos={novos} />
        {/* No layout, a campainha continua ligada ao trocar de tela. */}
        <Campainha novos={novos} />
      </header>
      <Atualizar segundos={8} />
      {pausada && <div className="esta-parada"><b>O site não está recebendo pedidos.</b> <Acao className="botao claro" acao={pausarLoja.bind(null, false)}>Voltar a receber</Acao></div>}
      <main>{children}</main>
      <FaixaAviso />
    </>
  );
}
