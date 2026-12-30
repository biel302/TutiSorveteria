"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ClipboardList, IceCreamCone, Package, Store, Users } from "lucide-react";

const LINKS = [
  { href: "/painel", nome: "Pedidos", Icone: ClipboardList },
  { href: "/painel/estoque", nome: "Estoque", Icone: Package },
  { href: "/painel/cardapio", nome: "Cardápio", Icone: IceCreamCone, dono: true },
  { href: "/painel/vendas", nome: "Vendas", Icone: BarChart3, dono: true },
  { href: "/painel/loja", nome: "Loja", Icone: Store, dono: true },
  { href: "/painel/equipe", nome: "Equipe", Icone: Users, dono: true },
];

export function Menu({ dono, novos }: { dono: boolean; novos: number }) {
  const aqui = usePathname();
  return (
    <nav className="menu" aria-label="Partes do painel">
      {LINKS.filter((l) => dono || !l.dono).map(({ href, nome, Icone }) => (
        <Link key={href} href={href} aria-current={(href === "/painel" ? aqui === href : aqui.startsWith(href)) ? "page" : undefined}>
          <Icone aria-hidden /> {nome}{href === "/painel" && novos > 0 && <b className="novos">{novos}</b>}
        </Link>
      ))}
    </nav>
  );
}
