import { Minus, Plus } from "lucide-react";

export function Quantidade({ valor, mudar, nome, maximo, permiteRetirar, comPalavra }: { valor: number; mudar: (n: number) => void; nome: string; maximo: number; permiteRetirar?: boolean; /** Onde há espaço, escreve "Menos" e "Mais" em vez do sinal. */ comPalavra?: boolean }) {
  const retirar = permiteRetirar && valor === 1;
  return (
    <div className={comPalavra ? "quantidade com-palavra" : "quantidade"} role="group" aria-label={`Quantidade de ${nome}`}>
      <button type="button" className={retirar ? "retirar" : undefined} onClick={() => mudar(valor - 1)} disabled={valor <= 1 && !permiteRetirar} aria-label={retirar ? `Retirar ${nome}` : "Menos"}>
        {retirar ? "Retirar" : comPalavra ? "Menos" : <Minus aria-hidden />}
      </button>
      <output aria-live="polite">{valor}</output>
      <button type="button" onClick={() => mudar(valor + 1)} disabled={valor >= maximo} aria-label="Mais">{comPalavra ? "Mais" : <Plus aria-hidden />}</button>
    </div>
  );
}
