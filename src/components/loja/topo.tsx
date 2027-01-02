import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import { Marca } from "../desenhos";

export function Topo({ nome, situacao, voltar, conta }: { nome: string; situacao?: { aberta: boolean; texto: string }; voltar?: string; /** Quem está conectado vê "Minha conta"; sem esta opção, nada aparece. */ conta?: "entrar" | "conta" }) {
  return (
    <header className="topo">
      <Link href="/" className="marca"><Marca /> <span>{nome}</span></Link>
      {situacao && <p className={situacao.aberta ? "situacao aberta" : "situacao"}>{situacao.texto}</p>}
      {conta && <Link href={`/${conta}`} className="voltar"><UserRound size={22} aria-hidden /> {conta === "conta" ? "Minha conta" : "Entrar"}</Link>}
      {voltar && <Link href="/" className="voltar"><ArrowLeft size={22} aria-hidden /> {voltar}</Link>}
    </header>
  );
}
