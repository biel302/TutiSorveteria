/** As três linhas que o site vende, na ordem em que aparecem. Copo, cascão e açaí montado são só na loja. */
export const LINHAS = ["sorvete", "acai", "picole"] as const;
export type Linha = (typeof LINHAS)[number];

export const NOME_LINHA: Record<Linha, { plural: string; singular: string }> = {
  sorvete: { plural: "Potes de sorvete", singular: "Pote de sorvete" },
  acai: { plural: "Potes de açaí", singular: "Pote de açaí" },
  picole: { plural: "Picolés", singular: "Picolé" },
};
