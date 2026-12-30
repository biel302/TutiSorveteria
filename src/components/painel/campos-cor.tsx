"use client";

import { useState } from "react";
import { Cuba } from "../desenhos";

export function CamposCor(inicial: { cor: string; mescla: string | null; pedacos: boolean }) {
  const [cor, setCor] = useState(inicial.cor);
  const [temMescla, setTemMescla] = useState(inicial.mescla !== null);
  const [mescla, setMescla] = useState(inicial.mescla ?? "#5b3324");
  const [pedacos, setPedacos] = useState(inicial.pedacos);
  return (
    <fieldset className="cores">
      <legend>Como aparece na vitrine</legend>
      <Cuba cor={cor} cor_mescla={temMescla ? mescla : null} pedacos={temMescla && pedacos} />
      <label>Cor do sorvete <input type="color" name="cor" value={cor} onChange={(e) => setCor(e.target.value)} /></label>
      <label className="marcar"><input type="checkbox" name="mescla" checked={temMescla} onChange={(e) => setTemMescla(e.target.checked)} /> Tem calda ou pedaços</label>
      {temMescla && <label>Cor da calda ou dos pedaços <input type="color" name="cor_mescla" value={mescla} onChange={(e) => setMescla(e.target.value)} /></label>}
      {temMescla && <label className="marcar"><input type="checkbox" name="pedacos" checked={pedacos} onChange={(e) => setPedacos(e.target.checked)} /> É em pedaços, como o flocos</label>}
    </fieldset>
  );
}
