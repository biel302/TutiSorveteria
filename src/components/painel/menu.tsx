"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Bike, ClipboardList, IceCreamCone, Menu as Linhas, Package, Store } from "lucide-react";

type Item = { href: string; nome: string; Icone: typeof Bike; dono?: boolean; /** No celular fica dentro de Mais. */ soLargo?: boolean };
const LINKS: Item[] = [
  { href: "/painel", nome: "Pedidos", Icone: ClipboardList },
  { href: "/painel/entregas", nome: "Entregas", Icone: Bike },
  { href: "/painel/estoque", nome: "Estoque", Icone: Package },
  { href: "/painel/cardapio", nome: "Cardápio", Icone: IceCreamCone, dono: true },
  { href: "/painel/vendas", nome: "Vendas", Icone: BarChart3, dono: true, soLargo: true },
  { href: "/painel/loja", nome: "Loja", Icone: Store, dono: true, soLargo: true },
  { href: "/painel/mais", nome: "Mais", Icone: Linhas },
];
const DENTRO_DE_MAIS = ["/painel/mais", "/painel/equipe", "/painel/anteriores"];

export function Menu({ dono, novos, entregas }: { dono: boolean; novos: number; entregas: number }) {
  const aqui = usePathname();
  const numero: Record<string, number> = { "/painel": novos, "/painel/entregas": entregas };
  const atual = (href: string) => (href === "/painel/mais" ? DENTRO_DE_MAIS.some((d) => aqui.startsWith(d)) : href === "/painel" ? aqui === href : aqui.startsWith(href));
  return (
    <nav className="menu" aria-label="Partes do painel">
      {LINKS.filter((l) => dono || !l.dono).map(({ href, nome, Icone, soLargo }) => (
        <Link key={href} href={href} aria-current={atual(href) ? "page" : undefined} className={soLargo ? "so-largo" : undefined}>
          <span className="icone"><Icone aria-hidden />{numero[href]! > 0 && <b className={href === "/painel" ? "conta-menu novos" : "conta-menu"}>{numero[href]}</b>}</span>
          {nome}
        </Link>
      ))}
    </nav>
  );
}
