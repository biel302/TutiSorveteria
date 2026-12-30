/** Deixa só DDD + número (10 ou 11 dígitos); null se estiver incompleto. */
export function lerTelefone(texto: string): string | null {
  const d = texto.replace(/\D/g, "").replace(/^0+/, "");
  const n = d.length >= 12 && d.startsWith("55") ? d.slice(2) : d;
  return n.length === 10 || n.length === 11 ? n : null;
}

/** Vai pondo parênteses e traço enquanto a pessoa digita. */
export function formatarDigitando(texto: string): string {
  const d = texto.replace(/\D/g, "").replace(/^0+/, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (d.length < 3) return d;
  const corte = d.length > 10 || d[2] === "9" ? 7 : 6; // celular tem 9 dígitos
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${d.length > corte ? `-${d.slice(corte)}` : ""}`;
}

export const mostrarTelefone = (n: string) => n.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
