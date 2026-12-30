import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, ChevronRight, History, LogOut, Store, Users } from "lucide-react";
import { fazerLogout } from "../../acoes";
import { Instalar } from "@/components/instalar";
import { exigirEquipe } from "@/lib/sessao";

export const metadata: Metadata = { title: "Mais" };

const LINKS = [
  { href: "/painel/anteriores", nome: "Pedidos terminados", texto: "Ver os que já foram entregues ou cancelados", Icone: History },
  { href: "/painel/vendas", nome: "Vendas", texto: "Quanto vendeu hoje, na semana e no mês", Icone: BarChart3, dono: true, noMenu: true },
  { href: "/painel/loja", nome: "Loja", texto: "Endereço, horários e cidades de entrega", Icone: Store, dono: true, noMenu: true },
  { href: "/painel/equipe", nome: "Equipe", texto: "Quem pode usar este painel", Icone: Users, dono: true },
];

export default async function Mais() {
  const eu = await exigirEquipe();
  return (
    <>
      <h1>Olá, {eu.nome}</h1>
      <ul className="atalhos">
        {LINKS.filter((l) => eu.dono || !l.dono).map(({ href, nome, texto, Icone, noMenu }) => (
          <li key={href} className={noMenu ? "so-celular" : undefined}><Link href={href}><Icone aria-hidden /><span><strong>{nome}</strong><small>{texto}</small></span><ChevronRight aria-hidden /></Link></li>
        ))}
      </ul>
      <Instalar className="caixa instalar-painel" titulo="Painel na tela do celular" texto="Instale e abra o painel com um toque, sem procurar o site." />
      <form action={fazerLogout}><button className="botao claro"><LogOut aria-hidden /> Sair do painel</button></form>
    </>
  );
}
