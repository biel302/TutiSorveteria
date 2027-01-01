"use client";

import { useState, useTransition } from "react";
import { Route } from "lucide-react";
import { desfazerSaida, sairComEntregas } from "@/app/painel/acoes";
import { tentar } from "../tentar";
import { anotar, mostrar, toqueRepetido } from "./recem";

type Linha = { id: number; nome: string; onde: string; itens: string; cobrar: string };

/** Marca quais entregas vão agora. Tudo começa marcado, até as que ficam prontas com a tela aberta. */
export function EscolherEntregas({ entregas, maximo }: { entregas: Linha[]; maximo: number }) {
  const [ficam, setFicam] = useState<ReadonlySet<number>>(new Set());
  const [erro, setErro] = useState("");
  const [saindo, sair] = useTransition();
  const vao = entregas.filter((e) => !ficam.has(e.id)).slice(0, maximo);
  const trocar = (id: number) => {
    const novo = new Set(ficam);
    if (!novo.delete(id)) novo.add(id);
    setFicam(novo);
  };
  return (
    <div className="escolher">
      <ul>
        {entregas.map((e) => (
          <li key={e.id}>
            <label>
              <input type="checkbox" checked={vao.includes(e)} disabled={!vao.includes(e) && vao.length === maximo} onChange={() => trocar(e.id)} />
              <span><strong>Pedido {e.id}, {e.nome}</strong>{e.onde}<span className="itens-linha">{e.itens}</span><small>{e.cobrar}</small></span>
            </label>
          </li>
        ))}
      </ul>
      {entregas.length > maximo && <p>Vão até {maximo} entregas por vez, que é o limite do Google Maps. As outras ficam para a próxima saída.</p>}
      <button
        type="button" className="botao largo principal" disabled={saindo || !vao.length} aria-busy={saindo}
        onClick={() => { if (!toqueRepetido()) sair(async () => { const ids = vao.map((e) => e.id); const r = await tentar(() => sairComEntregas(ids)); setErro(r.erro ?? ""); if (r.certo) { anotar({ texto: r.certo, desfazer: desfazerSaida.bind(null, ids) }); mostrar(() => document.getElementById(`parada-${ids[0]}`)?.closest(".saida"), "start"); } }); }}
      >
        <Route aria-hidden /> {saindo ? "Montando a rota…" : !vao.length ? "Marque quem vai agora" : vao.length === 1 ? "Sair com 1 entrega" : `Sair com ${vao.length} entregas`}
      </button>
      {erro && <p role="alert" className="aviso erro">{erro}</p>}
    </div>
  );
}
