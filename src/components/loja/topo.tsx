import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Marca } from "../desenhos";

export function Topo({ nome, situacao, voltar }: { nome: string; situacao?: { aberta: boolean; texto: string }; voltar?: string }) {
  return (
    <header className="topo">
      <Link href="/" className="marca"><Marca /> <span>{nome}</span></Link>
      {situacao && <p className={situacao.aberta ? "situacao aberta" : "situacao"}>{situacao.texto}</p>}
      {voltar && <Link href="/" className="voltar"><ArrowLeft size={22} aria-hidden /> {voltar}</Link>}
    </header>
  );
}
