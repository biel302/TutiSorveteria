/** Prende a unidade ao número: "60 minutos" não se parte entre duas linhas. */
export const semQuebra = (t: string) => t.replace(/(\d) (?=\S)/g, "$1\u00a0");
