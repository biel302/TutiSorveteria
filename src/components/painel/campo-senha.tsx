"use client";

import { useState } from "react";

export function CampoSenha() {
  const [ver, setVer] = useState(false);
  return (<>
    <label className="campo"><span>Senha</span><input name="senha" type={ver ? "text" : "password"} required autoComplete="current-password" autoCapitalize="none" /></label>
    <label className="marcar"><input type="checkbox" checked={ver} onChange={() => setVer(!ver)} /> Mostrar a senha</label>
  </>);
}
