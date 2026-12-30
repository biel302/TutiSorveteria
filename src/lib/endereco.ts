/** Null se dá para entregar. Data no nome da rua ("Rua 7 de Setembro") não vale como número da casa. */
export function faltaNoEndereco(t: string): string | null {
  if (t.trim().length < 5) return "Escreva a rua e o número.";
  const temNumero = /\d/.test(t.replace(/\d+º?\s+de\s/gi, "")) || /\bs\s*\/\s*n|sem n[úu]mero/i.test(t);
  return temNumero ? null : "Falta o número da casa. Se não tiver, escreva: sem número.";
}
