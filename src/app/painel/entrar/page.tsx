import type { Metadata } from "next";
import { fazerLogin } from "../acoes";
import { Instalar } from "@/components/instalar";
import { Marca } from "@/components/desenhos";
import { CampoSenha } from "@/components/painel/campo-senha";
import { Formulario } from "@/components/painel/formulario";

export const metadata: Metadata = { title: "Entrar" };

export default function Entrar() {
  return (
    <main className="entrar">
      <Marca tamanho={96} />
      <h1>Painel da loja</h1>
      <Formulario acao={fazerLogin} botao="Entrar">
        <label className="campo"><span>Usuário</span><input name="usuario" required autoComplete="username" autoCapitalize="none" /></label>
        <CampoSenha />
      </Formulario>
      <p>Esqueceu a senha? Peça para o dono da loja criar uma nova em Equipe.</p>
      <Instalar className="caixa instalar-painel" titulo="Painel na tela do celular" texto="Instale e abra com um toque." />
    </main>
  );
}
