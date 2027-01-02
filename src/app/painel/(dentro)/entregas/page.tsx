import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUp, MapPin, Navigation, Phone } from "lucide-react";
import { mudarParada } from "../../acoes";
import { Acao } from "@/components/painel/acao";
import { Avancar, AvisarCliente, cobranca, enderecoCompleto, itensEmLinha, MaisOpcoes } from "@/components/painel/cartao-pedido";
import { EscolherEntregas } from "@/components/painel/escolher-entregas";
import { FUSO, lerLoja, pontoDeSaida } from "@/lib/loja";
import { entregasEmAndamento, pedidosEmAndamento, type Entrega } from "@/lib/pedidos";
import { combinadoDe, quandoChega } from "@/lib/janelas";
import { linkParada, linkRota, MAXIMO_PARADAS } from "@/lib/rota";
import { exigirEquipe } from "@/lib/sessao";

export const metadata: Metadata = { title: "Entregas" };
const dia = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit" });
const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });

export default async function Entregas() {
  await exigirEquipe();
  const [loja, entregas, pedidos] = await Promise.all([lerLoja(), entregasEmAndamento(), pedidosEmAndamento()]);
  const prontas = entregas.filter((p) => p.status === "pronto");
  const primeira = Math.max(new Date().getTime(), Math.min(...prontas.map((p) => p.entrega_de?.getTime() ?? Infinity)));
  const saidas = Map.groupBy(entregas.filter((p) => p.status === "a_caminho"), (p) => p.saida!);
  const naCozinha = pedidos.filter((p) => p.tipo === "entrega" && (p.status === "novo" || p.status === "preparando")).length;
  const escolher = (
    <section className="caixa" aria-labelledby="prontas">
      <h2 id="prontas">Prontas para sair</h2>
      {prontas.length ? (<>
        <p>Deixe marcado o que vai agora. O painel monta a ordem das paradas.</p>
        <EscolherEntregas maximo={MAXIMO_PARADAS} entregas={prontas.map((p) => ({ id: p.id, nome: p.nome, onde: enderecoCompleto(p), itens: itensEmLinha(p), cobrar: cobranca(p).texto, quando: combinado(p), nesta: !p.entrega_de || p.entrega_de.getTime() <= primeira }))} />
      </>) : <p className="vazio">Nenhuma entrega pronta. Em Pedidos, toque em “Está pronto” e ela aparece aqui.</p>}
      {naCozinha > 0 && <p><Link href="/painel">{naCozinha === 1 ? "Mais 1 entrega ainda não está pronta" : `Mais ${naCozinha} entregas ainda não estão prontas`}</Link></p>}
    </section>
  );
  return (
    <>
      <h1>Entregas</h1>
      {prontas.length > 0 && escolher}
      {[...saidas].map(([saida, paradas]) => <Saida key={saida} paradas={paradas} loja={loja.nome} saida={pontoDeSaida(loja)} />)}
      {!prontas.length && escolher}
    </>
  );
}

const combinado = (p: Entrega) => { const c = combinadoDe(p); return c && `Entregar ${quandoChega(c)}`; };
const lista = new Intl.ListFormat("pt-BR");

function Saida({ paradas, loja, saida }: { paradas: Entrega[]; loja: string; saida: string }) {
  const quando = paradas[0]!.saiu_em!;
  const outroDia = dia.format(quando) !== dia.format(new Date());
  const saiu = outroDia ? `de ${dia.format(quando)}, ${hora.format(quando)}` : `das ${hora.format(quando)}`;
  return (
    <section className="caixa saida" aria-label={`Saída ${saiu}`}>
      <h2>Saída {saiu}: {lista.format(new Set(paradas.map((p) => p.cidade ?? "entrega")))}</h2>
      {outroDia && <p className="aviso">Esta saída é de outro dia e ainda está aberta. Se já foi entregue, toque em “Foi entregue”.</p>}
      {saida
        ? <a className="botao largo principal mapa" href={linkRota(saida, paradas)} target="_blank" rel="noopener"><Navigation aria-hidden /> Abrir no Google Maps</a>
        : <p className="aviso">Em Loja, escreva de onde saem as entregas para abrir a rota completa no mapa.</p>}
      <p>{paradas.length === 1 ? "Falta 1 parada, depois volta para o ponto de saída." : `Faltam ${paradas.length} paradas, depois volta para o ponto de saída.`}</p>
      {paradas.length > 1 && <p className="carregar"><b>Coloque as sacolas no carro nesta ordem:</b> pedido {[...paradas].reverse().map((p) => p.id).join(", depois ")}. Assim a primeira entrega fica na frente.</p>}
      {paradas.length > 1 && (
        <details className="mais-opcoes ordem">
          <summary><span className="se-fechado">Mudar a ordem das paradas</span><span className="se-aberto">Pronto, fechar</span></summary>
          <ol className="linhas">
            {paradas.map((p, i) => (
              <li key={p.id} data-realce>
                <div><strong>{i + 1}. {p.nome}</strong><small>{[p.bairro, p.cidade].filter(Boolean).join(", ")}</small></div>
                <Acao className="botao claro" acao={mudarParada.bind(null, p.id, "antes")} disabled={i === 0} aria-label={`Subir a parada de ${p.nome}`}><ArrowUp aria-hidden /> Subir</Acao>
                <Acao className="botao claro" acao={mudarParada.bind(null, p.id, "depois")} disabled={i === paradas.length - 1} aria-label={`Descer a parada de ${p.nome}`}><ArrowDown aria-hidden /> Descer</Acao>
              </li>
            ))}
          </ol>
        </details>
      )}
      <ol className="paradas">
        {paradas.map((p, i) => {
          const conta = cobranca(p);
          return (
            <li key={p.id} id={`parada-${p.id}`} aria-label={`Parada ${i + 1}, pedido ${p.id}`}>
              <span className="numero-parada" aria-hidden>{i + 1}</span>
              <div>
                <div className="levar">
                  <h3>{p.nome}<small>Sacola do pedido {p.id}</small></h3>
                  {p.entrega_de && <p className="itens-linha">{combinado(p)}</p>}
                  <p className="onde">{enderecoCompleto(p)}{p.complemento && <b>{p.complemento}</b>}</p>
                  <p className="itens-linha">{itensEmLinha(p)}</p>
                  <p className={conta.pago ? "conta-pedido pago" : "conta-pedido"}>{conta.texto}</p>
                  {p.observacao && <p className="recado">Recado: {p.observacao}</p>}
                </div>
                <div className="fazer">
                  <Avancar pedido={p} />
                  <div className="acoes-parada">
                    <a className="botao claro" href={linkParada(p)} target="_blank" rel="noopener"><MapPin aria-hidden /> Mapa</a>
                    <a className="botao claro" href={`tel:+55${p.telefone}`}><Phone aria-hidden /> Ligar</a>
                    <AvisarCliente pedido={p} loja={loja} texto="WhatsApp" />
                  </div>
                  <MaisOpcoes pedido={p} loja={loja} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
