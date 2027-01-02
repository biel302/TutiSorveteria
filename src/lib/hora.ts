// Sem banco: o navegador também usa.
// shortcut: fuso fixo de Brasília; vira campo da configuração se a loja for em outro fuso.
export const FUSO = "America/Sao_Paulo";

/** "11:15" -> "11h15"; "12:00" -> "12h" */
export const curta = (h: string) => h.replace(/^0/, "").replace(":00", "h").replace(":", "h");
