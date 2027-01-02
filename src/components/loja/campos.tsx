import type { LucideIcon } from "lucide-react";

/** `erros` traz a mensagem de cada campo, pelo nome. */
export function Campo({ nome, titulo, ajuda, erros, ...resto }: { nome: string; titulo: string; ajuda?: string; erros: Partial<Record<string, string | false>> } & React.ComponentProps<"input">) {
  const erro = erros[nome];
  return (
    <label className={erro ? "campo com-falta" : "campo"}>
      <span>{titulo}</span>
      <input name={nome} aria-invalid={Boolean(erro)} aria-describedby={erro ? `falta-${nome}` : undefined} {...resto} />
      {erro ? <small className="falta" id={`falta-${nome}`} role="alert">{erro}</small> : ajuda && <small>{ajuda}</small>}
    </label>
  );
}

export function Opcao({ nome, marcado, escolher, titulo, texto, Icone }: { nome: string; marcado: boolean; escolher: () => void; titulo: string; texto?: React.ReactNode; Icone?: LucideIcon }) {
  return (
    <label className={marcado ? "opcao marcado" : "opcao"}>
      <input type="radio" name={nome} checked={marcado} onChange={escolher} required />
      {Icone && <Icone aria-hidden />}
      <span><strong>{titulo}</strong>{texto && <small>{texto}</small>}</span>
    </label>
  );
}
