import { Atualizar } from "@/components/atualizar";
import { Marca } from "@/components/desenhos";
import { Campainha } from "@/components/painel/campainha";
import { FaixaAviso } from "@/components/painel/faixa-aviso";
import { Menu } from "@/components/painel/menu";
import { contarPendentes } from "@/lib/pedidos";
import { exigirEquipe } from "@/lib/sessao";

export default async function Dentro({ children }: { children: React.ReactNode }) {
  const eu = await exigirEquipe();
  const { novos, entregas } = await contarPendentes();
  return (
    <>
      <header className="barra">
        <Marca tamanho={48} />
        <Menu dono={eu.dono} novos={novos} entregas={entregas} />
        {/* No layout, a campainha continua ligada ao trocar de tela. */}
        <Campainha novos={novos} />
      </header>
      <Atualizar segundos={8} />
      <main>{children}</main>
      <FaixaAviso />
    </>
  );
}
