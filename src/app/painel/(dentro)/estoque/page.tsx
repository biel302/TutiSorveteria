import type { Metadata } from "next";
import { contarEstoque, somarEstoque } from "../../acoes";
import { Figura } from "@/components/desenhos";
import { Acao } from "@/components/painel/acao";
import { Formulario } from "@/components/painel/formulario";
import { Janela } from "@/components/painel/janela";
import { listarProdutos } from "@/lib/cardapio";
import { LINHAS, NOME_LINHA } from "@/lib/linhas";
import { exigirEquipe } from "@/lib/sessao";

export const metadata: Metadata = { title: "Estoque" };
const POUCO = 5;

export default async function Estoque() {
  await exigirEquipe();
  const produtos = await listarProdutos();
  const contados = produtos.filter((p) => p.estoque !== null);
  const acabando = contados.filter((p) => p.ativo && p.estoque! <= POUCO);
  return (
    <>
      <h1>Estoque</h1>
      {acabando.length > 0 && (
        <div className="aviso acabando"><b>Acabou ou está acabando</b><ul>{acabando.map((p) => <li key={p.id}><a href={`#produto-${p.id}`}>{p.nome}</a>: {p.estoque ? `só ${p.estoque}` : "acabou"}</li>)}</ul></div>
      )}
      <section className="caixa" aria-labelledby="t-produtos">
        <h2 id="t-produtos">Quantidade de produtos</h2>
        <p>O site diminui sozinho a cada pedido. Aqui você acerta quando vende no balcão ou quando chega mercadoria.</p>
        {!contados.length && <p className="vazio">Nenhum produto com contagem. Em Cardápio, abra o produto e marque “Contar quantos tenho”.</p>}
        {LINHAS.filter((l) => contados.some((p) => p.linha === l)).map((l) => (
          <section key={l} className="grupo" aria-labelledby={`g-${l}`}>
            <h3 id={`g-${l}`}>{NOME_LINHA[l].plural}</h3>
            <ul className="linhas">
              {contados.filter((p) => p.linha === l).map((p) => (
                <li key={p.id} id={`produto-${p.id}`} className="contagem">
                  <span className="amostra"><Figura produto={p} /></span>
                  <div><strong>{p.nome}</strong>{!p.ativo && <small>Escondido do site</small>}{p.estoque! <= POUCO && <small className="pouco">{p.estoque ? "Está acabando" : "Acabou"}</small>}</div>
                  <div className="somar">
                    <Acao className="redondo menos-dez" semEspera calado acao={somarEstoque.bind(null, p.id, -10)} disabled={p.estoque === 0} aria-label={`Tirar 10 de ${p.nome}`}>−10</Acao>
                    <Acao className="redondo" semEspera acao={somarEstoque.bind(null, p.id, -1)} calado disabled={p.estoque === 0} aria-label={`Tirar 1 de ${p.nome}`}>−1</Acao>
                    <output aria-live="polite" aria-label={`Tem ${p.estoque} de ${p.nome}`}><span key={p.estoque}>{p.estoque}</span></output>
                    <Acao className="redondo" semEspera acao={somarEstoque.bind(null, p.id, 1)} calado aria-label={`Pôr 1 em ${p.nome}`}>+1</Acao>
                    <Acao className="redondo dez" semEspera acao={somarEstoque.bind(null, p.id, 10)} calado aria-label={`Pôr 10 em ${p.nome}`}>+10</Acao>
                    <Janela botao="Corrigir" titulo={p.nome}>
                      <Formulario acao={contarEstoque} botao="Salvar contagem" className="na-janela" limpar>
                        <input type="hidden" name="id" value={p.id} />
                        <label className="campo"><span>Contei e tenho</span><input name="estoque" inputMode="numeric" required /><small>Agora o site acha que tem {p.estoque}.</small></label>
                      </Formulario>
                    </Janela>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
    </>
  );
}
