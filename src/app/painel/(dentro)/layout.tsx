import { LogOut } from "lucide-react";
import { fazerLogout } from "../acoes";
import { Atualizar } from "@/components/atualizar";
import { Campainha } from "@/components/painel/campainha";
import { Menu } from "@/components/painel/menu";
import { contarNovos } from "@/lib/pedidos";
import { exigirEquipe } from "@/lib/sessao";

export default async function Dentro({ children }: { children: React.ReactNode }) {
  const eu = await exigirEquipe();
  const novos = await contarNovos();
  return (
    <>
      <header className="barra">
        <Menu dono={eu.dono} novos={novos} />
        {/* No layout, a campainha continua ligada ao trocar de tela. */}
        <Campainha novos={novos} />
        <form action={fazerLogout}><span>{eu.nome}</span><button><LogOut aria-hidden /> Sair</button></form>
      </header>
      <Atualizar segundos={8} />
      <main>{children}</main>
    </>
  );
}
