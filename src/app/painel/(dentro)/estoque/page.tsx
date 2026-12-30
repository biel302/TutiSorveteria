import type { Metadata } from "next";
import { contarEstoque, mudarSabor, somarEstoque } from "../../acoes";
import { Cuba, DesenhoProduto } from "@/components/desenhos";
import { Acao } from "@/components/painel/acao";
import { Formulario } from "@/components/painel/formulario";
import { listarProdutos, listarSabores } from "@/lib/cardapio";
import { exigirEquipe } from "@/lib/sessao";

export const metadata: Metadata = { title: "Estoque" };
const POUCO = 5;

export default async function Estoque() {
  await exigirEquipe();
  const [sabores, produtos] = await Promise.all([listarSabores(), listarProdutos()]);
  const contados = produtos.filter((p) => p.estoque !== null);
  return (
    <>
      <h1>Sabores de hoje</h1>
      <p>Acabou um sabor? Toque em <b>Acabou</b> e o site para de vender na hora.</p>
      <ul className="linhas">
        {sabores.map((s, i) => (
          <li key={s.id}>
            <span className="amostra"><Cuba cor={s.cor} cor_mescla={s.cor_mescla} variacao={i} /></span>
            <strong>{s.nome}</strong>
            <span className="chave" role="group" aria-label={s.nome}>
              <Acao className={s.disponivel ? "sim ligado" : "sim"} acao={mudarSabor.bind(null, s.id, true)} aria-label={`Tem ${s.nome}`}>Tem</Acao>
              <Acao className={s.disponivel ? "nao" : "nao ligado"} acao={mudarSabor.bind(null, s.id, false)} aria-label={`Acabou ${s.nome}`}>Acabou</Acao>
            </span>
          </li>
        ))}
      </ul>

      <h1>Quantidade de produtos</h1>
      <p>O site diminui sozinho a cada pedido. Aqui você acerta quando vende no balcão ou quando chega mercadoria.</p>
      {!contados.length && <p className="vazio">Nenhum produto com contagem. Em Cardápio, abra o produto e marque “Contar quantos tenho”.</p>}
      <ul className="linhas">
        {contados.map((p) => (
          <li key={p.id} className="contagem">
            <span className="amostra"><DesenhoProduto tipo={p.desenho} /></span>
            <div><strong>{p.nome}</strong>{p.estoque! <= POUCO && <small className="pouco">{p.estoque ? "Está acabando" : "Acabou"}</small>}</div>
            <div className="somar">
              <Acao className="redondo" acao={somarEstoque.bind(null, p.id, -1)} disabled={p.estoque === 0} aria-label={`Tirar 1 de ${p.nome}`}>−1</Acao>
              <output aria-label={`Tem ${p.estoque} de ${p.nome}`}>{p.estoque}</output>
              <Acao className="redondo" acao={somarEstoque.bind(null, p.id, 1)} aria-label={`Pôr 1 em ${p.nome}`}>+1</Acao>
              <Acao className="redondo" acao={somarEstoque.bind(null, p.id, 10)} aria-label={`Pôr 10 em ${p.nome}`}>+10</Acao>
            </div>
            <Formulario acao={contarEstoque} botao="Salvar" className="contei" limpar>
              <input type="hidden" name="id" value={p.id} />
              <label>Contei e tenho <input name="estoque" inputMode="numeric" size={4} required /></label>
            </Formulario>
          </li>
        ))}
      </ul>
    </>
  );
}
