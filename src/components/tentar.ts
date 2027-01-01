import { unstable_rethrow } from "next/navigation";

/** Chama uma ação do servidor; se a internet cair, devolve um erro para a tela em vez de derrubar a página. */
export async function tentar<T>(acao: () => Promise<T>): Promise<T | { erro: string; campo?: undefined; certo?: undefined; confirme?: undefined }> {
  try {
    return await acao();
  } catch (e) {
    unstable_rethrow(e); // redirecionamentos do Next chegam como exceção
    return { erro: "Não deu certo. Confira a internet e toque de novo." };
  }
}
