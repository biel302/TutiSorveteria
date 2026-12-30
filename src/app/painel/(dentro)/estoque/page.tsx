import type { Metadata } from "next";
import Link from "next/link";
import { contarEstoque, mudarSabor, somarEstoque } from "../../acoes";
import { Cuba, Figura } from "@/components/desenhos";
import { Acao } from "@/components/painel/acao";
import { Formulario } from "@/components/painel/formulario";
import { Janela } from "@/components/painel/janela";
import { Partes } from "@/components/painel/partes";
import { listarCategorias, listarProdutos, listarSabores } from "@/lib/cardapio";
import { exigirEquipe } from "@/lib/sessao";

export const metadata: Metadata = { title: "Estoque" };
const POUCO = 5;
const PARTES = { sabores: "Sabores", produtos: "Produtos" };

export default async function Estoque({ searchParams }: { searchParams: Promise<{ parte?: string }> }) {
  await exigirEquipe();
  const [{ parte }, sabores, produtos, categorias] = await Promise.all([searchParams, listarSabores(), listarProdutos(), listarCategorias()]);
  const aqui = parte === "produtos" ? parte : "sabores";
  const contados = produtos.filter((p) => p.estoque !== null);
  const semSabor = sabores.filter((s) => !s.disponivel);
  const acabando = contados.filter((p) => p.ativo && p.estoque! <= POUCO);
  return (
    <>
      <div className="cabeca">
        <h1>Estoque</h1>
        <Partes tela="/painel/estoque" partes={PARTES} aqui={aqui} />
      </div>
      {acabando.length + semSabor.length > 0 && (
        <div className="aviso acabando"><b>Acabou ou está acabando</b><ul>{acabando.map((p) => <li key={p.id}><Link href={`/painel/estoque?parte=produtos#produto-${p.id}`}>{p.nome}</Link>: {p.estoque ? `só ${p.estoque}` : "acabou"}</li>)}{semSabor.map((s) => <li key={`s${s.id}`}>Sabor {s.nome}: acabou</li>)}</ul></div>
      )}
      {aqui === "sabores" && <section className="caixa" aria-labelledby="t-sabores">
        <h2 id="t-sabores">Sabores de hoje</h2>
        <p>Acabou um sabor? Toque em <b>Acabou</b> e o site para de vender na hora.</p>
        <ul className="duas-colunas">
          {sabores.map((s, i) => (
            <li key={s.id}>
              <span className="amostra"><Cuba {...s} variacao={i} /></span>
              <strong>{s.nome}</strong>
              <span className="chave" role="group" aria-label={s.nome}>
                <Acao className={s.disponivel ? "sim ligado" : "sim"} aria-pressed={s.disponivel} semEspera acao={mudarSabor.bind(null, s.id, true)} aria-label={`Tem ${s.nome}`}>Tem</Acao>
                <Acao className={s.disponivel ? "nao" : "nao ligado"} aria-pressed={!s.disponivel} semEspera acao={mudarSabor.bind(null, s.id, false)} aria-label={`Acabou ${s.nome}`}>Acabou</Acao>
              </span>
            </li>
          ))}
        </ul>
      </section>}

      {aqui === "produtos" && <section className="caixa" aria-labelledby="t-produtos">
        <h2 id="t-produtos">Quantidade de produtos</h2>
        <p>O site diminui sozinho a cada pedido. Aqui você acerta quando vende no balcão ou quando chega mercadoria.</p>
        {!contados.length && <p className="vazio">Nenhum produto com contagem. Em Cardápio, abra o produto e marque “Contar quantos tenho”.</p>}
        {categorias.filter((c) => contados.some((p) => p.categoria_id === c.id)).map((c) => (
          <section key={c.id} className="grupo" aria-labelledby={`g${c.id}`}>
            <h3 id={`g${c.id}`}>{c.nome}</h3>
            <ul className="linhas">
              {contados.filter((p) => p.categoria_id === c.id).map((p) => (
                <li key={p.id} id={`produto-${p.id}`} className="contagem">
                  <span className="amostra"><Figura produto={p} /></span>
                  <div><strong>{p.nome}</strong>{p.estoque! <= POUCO && <small className="pouco">{p.estoque ? "Está acabando" : "Acabou"}</small>}</div>
                  <div className="somar">
                    <Acao className="redondo" semEspera acao={somarEstoque.bind(null, p.id, -1)} desfazer={somarEstoque.bind(null, p.id, 1)} disabled={p.estoque === 0} aria-label={`Tirar 1 de ${p.nome}`}>−1</Acao>
                    <output aria-label={`Tem ${p.estoque} de ${p.nome}`}>{p.estoque}</output>
                    <Acao className="redondo" semEspera acao={somarEstoque.bind(null, p.id, 1)} desfazer={somarEstoque.bind(null, p.id, -1)} aria-label={`Pôr 1 em ${p.nome}`}>+1</Acao>
                    <Acao className="redondo dez" semEspera acao={somarEstoque.bind(null, p.id, 10)} desfazer={somarEstoque.bind(null, p.id, -10)} aria-label={`Pôr 10 em ${p.nome}`}>+10</Acao>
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
      </section>}
    </>
  );
}
