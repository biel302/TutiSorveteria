import { Minus, Plus, Trash2 } from "lucide-react";

export function Quantidade({ valor, mudar, nome, maximo, permiteRetirar }: { valor: number; mudar: (n: number) => void; nome: string; maximo: number; permiteRetirar?: boolean }) {
  const retirar = permiteRetirar && valor === 1;
  return (
    <div className="quantidade" role="group" aria-label={`Quantidade de ${nome}`}>
      <button type="button" onClick={() => mudar(valor - 1)} disabled={valor <= 1 && !permiteRetirar} aria-label={retirar ? `Retirar ${nome}` : "Diminuir"}>
        {retirar ? <Trash2 aria-hidden /> : <Minus aria-hidden />}
      </button>
      <output aria-live="polite">{valor}</output>
      <button type="button" onClick={() => mudar(valor + 1)} disabled={valor >= maximo} aria-label="Aumentar"><Plus aria-hidden /></button>
    </div>
  );
}
