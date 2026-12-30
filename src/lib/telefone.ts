/** Deixa só DDD + número (10 ou 11 dígitos); null se estiver incompleto. */
export function lerTelefone(texto: string): string | null {
  const d = texto.replace(/\D/g, "").replace(/^0+/, "");
  const n = d.length >= 12 && d.startsWith("55") ? d.slice(2) : d;
  return n.length === 10 || n.length === 11 ? n : null;
}

export const mostrarTelefone = (n: string) => n.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
