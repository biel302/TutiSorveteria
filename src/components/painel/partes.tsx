import Link from "next/link";

/** Abas no alto de uma tela com mais de um assunto. */
export const Partes = ({ tela, partes, aqui }: { tela: string; partes: Record<string, string>; aqui: string }) => (
  <nav className="ir-para" aria-label="Partes desta tela">
    {Object.entries(partes).map(([id, nome]) => <Link key={id} href={`${tela}?parte=${id}`} aria-current={id === aqui ? "page" : undefined}>{nome}</Link>)}
  </nav>
);
