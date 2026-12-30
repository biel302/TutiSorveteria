const base = (t: string) => t.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "");
const singular = (t: string) => base(t).replace(/s$/, "");

/** Debaixo de "Picolés Máximo", mostra "Clássico" em vez de "Picolé Máximo Clássico". Só corta palavras que estão no título. */
export function nomeCurto(nome: string, titulo: string): string {
  const doTitulo = new Set(titulo.split(/\s+/).map(singular));
  const palavras = nome.split(/\s+/);
  const i = palavras.findIndex((p) => !doTitulo.has(singular(p)));
  if (i <= 0 || !/^\p{L}{3}/u.test(palavras[i]!)) return nome;
  const resto = palavras.slice(i).join(" ");
  return resto[0]!.toLocaleUpperCase("pt-BR") + resto.slice(1);
}
