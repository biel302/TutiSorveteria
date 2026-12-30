import type { Metadata } from "next";
import { apagarPessoa, criarPessoa, trocarSenha } from "../../acoes";
import { Acao } from "@/components/painel/acao";
import { Formulario } from "@/components/painel/formulario";
import { sql } from "@/lib/db";
import { exigirDono, type Pessoa } from "@/lib/sessao";

export const metadata: Metadata = { title: "Equipe" };

export default async function Equipe() {
  const eu = await exigirDono();
  const pessoas = await sql<Pessoa[]>`select id, nome, usuario, dono from equipe order by nome`;
  return (
    <>
      <h1>Quem usa o painel</h1>
      <ul className="linhas">
        {pessoas.map((p) => (
          <li key={p.id} className="pessoa">
            <div><strong>{p.nome}</strong><small>Usuário: {p.usuario}. {p.dono ? "Pode mudar tudo." : "Vê pedidos e estoque."}</small></div>
            <Formulario acao={trocarSenha} botao="Trocar senha" className="em-linha" limpar>
              <input type="hidden" name="id" value={p.id} />
              <label className="campo"><span>Senha nova</span><input name="senha" type="text" autoComplete="off" required minLength={8} /></label>
            </Formulario>
            {p.id !== eu.id && <Acao className="botao claro perigo-leve" acao={apagarPessoa.bind(null, p.id)} pergunta={`${p.nome} não vai mais conseguir entrar. Continuar?`} confirmar="Sim, tirar acesso">Tirar acesso</Acao>}
          </li>
        ))}
      </ul>
      <h2>Nova pessoa</h2>
      <Formulario acao={criarPessoa} botao="Criar acesso" limpar>
        <label className="campo"><span>Nome</span><input name="nome" required /></label>
        <label className="campo"><span>Usuário para entrar</span><input name="usuario" required autoCapitalize="none" autoComplete="off" /><small>Sem espaço e sem acento. Exemplo: maria.</small></label>
        <label className="campo"><span>Senha</span><input name="senha" required minLength={8} autoComplete="off" /><small>8 letras ou números, no mínimo. Anote e entregue para a pessoa.</small></label>
        <label className="marcar"><input type="checkbox" name="dono" /> Pode mudar preços, ver vendas e mexer na equipe</label>
      </Formulario>
    </>
  );
}
