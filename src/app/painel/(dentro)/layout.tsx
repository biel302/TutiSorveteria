import { LogOut } from "lucide-react";
import { fazerLogout } from "../acoes";
import { Menu } from "@/components/painel/menu";
import { exigirEquipe } from "@/lib/sessao";

export default async function Dentro({ children }: { children: React.ReactNode }) {
  const eu = await exigirEquipe();
  return (
    <>
      <header className="barra">
        <Menu dono={eu.dono} />
        <form action={fazerLogout}><span>{eu.nome}</span><button><LogOut aria-hidden /> Sair</button></form>
      </header>
      <main>{children}</main>
    </>
  );
}
