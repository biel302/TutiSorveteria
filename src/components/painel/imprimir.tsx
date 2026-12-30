"use client";

import { useEffect } from "react";

export function Imprimir() {
  useEffect(() => { window.print(); }, []);
  return <button className="botao" onClick={() => window.print()}>Imprimir de novo</button>;
}
