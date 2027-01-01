import { Minus, Plus } from "lucide-react";

/** O nome por extenso ("Menos", "Mais") aparece onde cabe; no cartão estreito do celular fica só o sinal. */
export function Quantidade({ valor, mudar, nome, maximo, permiteRetirar, comPalavra }: { valor: number; mudar: (n: number) => void; nome: string; maximo: number; permiteRetirar?: boolean; /** Sempre por extenso, mesmo no celular. */ comPalavra?: boolean }) {
  const retirar = permiteRetirar && valor === 1;
  return (
    <div className={comPalavra ? "quantidade com-palavra" : "quantidade"} role="group" aria-label={`Quantidade de ${nome}`}>
      <button type="button" className={retirar ? "retirar" : undefined} onClick={() => mudar(valor - 1)} disabled={valor <= 1 && !permiteRetirar} aria-label={retirar ? `Retirar ${nome}` : "Menos"}>
        {retirar ? "Retirar" : <><Minus aria-hidden /><span className="palavra">Menos</span></>}
      </button>
      <output aria-live="polite">{valor}</output>
      <button type="button" onClick={() => mudar(valor + 1)} disabled={valor >= maximo} aria-label="Mais"><Plus aria-hidden /><span className="palavra">Mais</span></button>
    </div>
  );
}
