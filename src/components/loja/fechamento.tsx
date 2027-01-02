"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Banknote, Bike, CreditCard, MessageCircle, QrCode, Smartphone, Store } from "lucide-react";
import { fazerPedido } from "@/app/(loja)/acoes";
import type { Produto } from "@/lib/cardapio";
import { lerReais, paraCampo, reais } from "@/lib/dinheiro";
import { faltaNoEndereco } from "@/lib/endereco";
import type { Cidade } from "@/lib/loja";
import { PASSOS, passoPermitido, proximoPasso, type Passo } from "@/lib/passos";
import { nomePagamento, type FormaPagamento, type Tipo } from "@/lib/pedido-tipos";
import { fazerConta, type Promocoes } from "@/lib/promocoes";
import { MAXIMO_POR_ITEM, type ItemSacola } from "@/lib/sacola-tipos";
import { formatarDigitando, lerTelefone } from "@/lib/telefone";
import { linkWhatsApp, textoSacola } from "@/lib/whatsapp";
import { semQuebra } from "@/lib/sem-quebra";
import { DesenhoProduto, Figura } from "../desenhos";
import { Campo, Opcao } from "./campos";
import { Quantidade } from "./quantidade";
import { guardarRascunho, lerDados, lerRascunho, sacola, useSacola, type DadosCliente } from "./sacola-guardada";

type Props = {
  produtos: Produto[]; cidades: Cidade[]; whatsapp: string; endereco: string; retirada: boolean;
  pedidoMinimo: number; prazos: Record<Tipo, string>; situacao: { aberta: boolean; texto: string }; onlineAtivo: boolean;
  /** As próximas entregas, da mais cedo para a mais tarde; vazio quando sai assim que fica pronta. */
  saidas: { de: string; texto: string }[]; promocoes: Promocoes;
  /** O que a conta já sabe; null sem conta. */
  conta: Partial<DadosCliente> | null; podeEntrar: boolean;
};

const nada = () => () => {};

/** A sacola mora no navegador: o formulário só existe depois que ela pode ser lida. */
export function Fechamento(p: Props) {
  const noNavegador = useSyncExternalStore(nada, () => true, () => false);
  return noNavegador ? <Aberta {...p} /> : <main className="fechamento"><p>Abrindo a sacola…</p></main>;
}

function Aberta({ produtos, cidades, whatsapp, endereco, retirada, pedidoMinimo, prazos, situacao, onlineAtivo, saidas, promocoes, conta: daConta, podeEntrar }: Props) {
  const router = useRouter();
  const guardados = useSacola();
  const [antes] = useState(() => ({ ...lerDados(), ...Object.fromEntries(Object.entries(daConta ?? {}).filter(([, v]) => v)), ...lerRascunho() } as Partial<DadosCliente> & ReturnType<typeof lerRascunho>));
  const escolheTipo = retirada && cidades.length > 0;
  const [tipo, setTipo] = useState<Tipo | null>(escolheTipo ? antes.tipo ?? null : retirada ? "retirada" : cidades.length ? "entrega" : null);
  const [cidadeId, setCidadeId] = useState<number | null>(cidades.find((c) => c.id === antes.cidadeId)?.id ?? (cidades.length === 1 ? cidades[0]!.id : null));
  const [telefone, setTelefone] = useState(antes.telefone ?? "");
  const [pagamento, setPagamento] = useState<FormaPagamento | null>(antes.pagamento === "online" && !onlineAtivo ? null : antes.pagamento ?? null);
  const [escrito, setEscrito] = useState({ nome: antes.nome ?? "", endereco: antes.endereco ?? "", bairro: antes.bairro ?? "", complemento: antes.complemento ?? "", troco: antes.troco ?? "", observacao: antes.observacao ?? "" });
  const [escolhida, setEscolhida] = useState(antes.saida ?? "");
  const chega = saidas.find((s) => s.de === escolhida) ?? saidas[0]; // se o horário escolhido fechou, vale o próximo
  useEffect(() => guardarRascunho({ ...escrito, telefone, tipo, cidadeId, pagamento, saida: escolhida }), [escrito, telefone, tipo, cidadeId, pagamento, escolhida]);
  const [retirado, setRetirado] = useState<{ indice: number; item: ItemSacola; nome: string } | null>(null);
  const [erro, setErro] = useState("");
  const [erros, setErros] = useState<Erros>({});
  const [enviando, enviar] = useTransition();
  const pedido = useSearchParams().get("passo");
  /** Quem chegou a conferir sem passar pelo pagamento escolhe lá mesmo. */
  const [pagarNoFim, setPagarNoFim] = useState(pedido === "conferir");
  const chave = useRef({ conteudo: "", token: "" });

  const itens = guardados.map((g, indice) => {
    const produto = produtos.find((p) => p.id === g.produtoId);
    const problema = !produto ? "Saiu do cardápio"
      : produto.estoque === 0 ? "Acabou"
      : produto.estoque !== null && g.quantidade > produto.estoque ? `Só temos ${produto.estoque}` : null;
    return { ...g, indice, produto, problema };
  });

  const devolver = retirado && (
    <p className="retirado" role="status" key={retirado.item.produtoId}><span>{retirado.nome} saiu da sacola.</span> <button type="button" autoFocus className="botao claro" onClick={() => { sacola.repor(retirado.indice, retirado.item); setRetirado(null); }}>Pôr de volta</button></p>
  );

  if (!itens.length)
    return (
      <main className="fechamento vazia">
        <DesenhoProduto linha="sorvete" />
        <h1>{enviando ? "Enviando seu pedido…" : "Sua sacola está vazia"}</h1>
        {!enviando && devolver}
        {!enviando && <Link href="/" className="botao grande">Ver os produtos</Link>}
      </main>
    );

  const entrega = tipo === "entrega";
  const cidade = tipo === "entrega" ? cidades.find((c) => c.id === cidadeId) : undefined;
  const mesmaTaxa = cidades.every((c) => c.taxa === cidades[0]!.taxa);
  const taxaCerta = tipo !== "entrega" || Boolean(cidade) || mesmaTaxa;
  const conta = fazerConta(itens.flatMap((i) => (i.produto ? [{ linha: i.produto.linha, preco: i.produto.preco, quantidade: i.quantidade }] : [])), tipo === "entrega" && taxaCerta ? (cidade ?? cidades[0]!).taxa : 0, promocoes);
  const { subtotal, taxa } = conta;
  const faltaMinimo = entrega && conta.bruto < pedidoMinimo && `O pedido mínimo para entrega é ${reais(pedidoMinimo)}, sem contar a taxa. Faltam ${reais(pedidoMinimo - conta.bruto)}.`;
  const emTaxa = (t: number) => (t ? reais(t) : "grátis");
  const total = subtotal + taxa;
  const parcelas = (<>
    <div><dt>Produtos</dt><dd>{reais(conta.bruto)}</dd></div>
    {conta.desconto > 0 && <div><dt>Desconto nos picolés</dt><dd>−{reais(conta.desconto)}</dd></div>}
    {tipo === "entrega" && <div><dt>Entrega</dt><dd>{taxaCerta ? emTaxa(taxa) : "Escolha a cidade"}</dd></div>}
  </>);
  const temProblema = itens.some((i) => i.problema);
  const zap = whatsapp && linkWhatsApp(whatsapp, textoSacola(itens.filter((i) => i.produto).map((i) => ({
    nome: i.produto!.nome, preco: i.produto!.preco, quantidade: i.quantidade,
  })), {
    nome: escrito.nome, desconto: conta.desconto, chega: entrega && chega ? `Entrega ${chega.texto}` : undefined,
    taxa: tipo === "entrega" && taxaCerta ? taxa : null,
    receber: tipo === "retirada" ? "Vou buscar na loja." : tipo === "entrega" ? ["Entregar em", [escrito.endereco, escrito.bairro, cidade?.nome, escrito.complemento].map((t) => t?.trim()).filter(Boolean).join(", ") || "casa"].join(" ") : undefined,
    pagar: pagamento && pagamento !== "online" ? `Pagamento: ${nomePagamento(pagamento, tipo)}` : undefined,
  }));

  const lido = lerReais(escrito.troco);
  const trocoPara = lido || null; // vazio ou 0: não precisa de troco
  const curto = (n: "nome" | "bairro", minimo: number) => escrito[n].trim().length < minimo;
  const faltas: Erros = {
    tipo: !tipo && (escolheTipo ? "Escolha buscar na loja ou receber em casa." : "O site ainda não está recebendo pedidos.") || (escolheTipo && faltaMinimo),
    cidade: entrega && !cidade && "Escolha a cidade.",
    endereco: entrega && (faltaNoEndereco(escrito.endereco) ?? false),
    bairro: entrega && curto("bairro", 2) && "Escreva o bairro.",
    nome: curto("nome", 2) && "Escreva seu nome.",
    telefone: !lerTelefone(telefone) && (telefone ? "Faltam números. Escreva o DDD e o telefone inteiro." : "Escreva seu telefone com DDD."),
    pagamento: !pagamento && "Escolha como você quer pagar.",
    troco: pagamento === "dinheiro" && Boolean(escrito.troco) && (lido === null ? "Escreva só o valor. Exemplo: 50." : trocoPara !== null && trocoPara < total && `Escreva um valor maior que ${reais(total)}.`),
  };
  const escrever = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setEscrito({ ...escrito, [e.target.name]: e.target.value });
  const travaSacola = temProblema ? "Ajuste os produtos marcados em vermelho para continuar." : !escolheTipo && faltaMinimo;
  const incompletos = PASSOS.filter((p) => (p === "sacola" ? !situacao.aberta || travaSacola : CAMPOS[p]?.some((n) => faltas[n])));
  const passo = passoPermitido(pedido, incompletos);
  const numero = PASSOS.indexOf(passo) + 1;

  /** Cada passo entra no histórico: o botão de voltar do celular volta um passo, não sai da compra. */
  function ir(para: Passo) {
    setErros({});
    setErro("");
    window.history.pushState({ daSacola: true }, "", para === "sacola" ? "/sacola" : `/sacola?passo=${para}`);
  }
  function voltar() {
    setErros({});
    setErro("");
    if (window.history.state?.daSacola) window.history.back();
    else ir(PASSOS[numero - 2]!);
  }

  /** Segue para o próximo passo, ou mostra o que falta neste e leva até lá. */
  function continuar(form: HTMLFormElement) {
    const campos = passo === "conferir" ? CAMPOS.pagamento! : CAMPOS[passo] ?? [];
    const primeira = campos.find((n) => faltas[n]);
    if (primeira) {
      setErros(Object.fromEntries(campos.map((n) => [n, faltas[n]])));
      const alvo = form.querySelector<HTMLElement>(`[name="${primeira}"]`);
      alvo?.focus({ preventScroll: true });
      (alvo?.closest(".opcoes, .campo") ?? alvo)?.scrollIntoView({ block: "center" });
      return;
    }
    if (passo === "sacola" && travaSacola) return setErro(travaSacola);
    const para = proximoPasso(passo, incompletos, pagarNoFim);
    if (passo === "pagamento") setPagarNoFim(false);
    else if (para === "conferir" && incompletos.includes("pagamento")) setPagarNoFim(true);
    ir(para);
  }

  function aoEnviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    if (!situacao.aberta) return;
    if (passo !== "conferir" || incompletos.length) return continuar(e.currentTarget);
    if (!tipo || !pagamento) return;
    const dados = {
      nome: escrito.nome, telefone, tipo, cidadeId, endereco: escrito.endereco, bairro: escrito.bairro, complemento: escrito.complemento,
      pagamento, trocoPara, observacao: escrito.observacao, totalVisto: total, entregaEscolhida: entrega ? chega?.de ?? null : null,
      itens: guardados.map(({ produtoId, quantidade }) => ({ produtoId, quantidade })),
    };
    // Reenviar o mesmo pedido (internet caiu, clique duplo) usa o mesmo token e não duplica.
    const conteudo = JSON.stringify(dados);
    if (chave.current.conteudo !== conteudo) chave.current = { conteudo, token: novoToken() };
    const { token } = chave.current;
    enviar(async () => {
      try {
        const r = await fazerPedido({ ...dados, token });
        if (r.erro !== undefined) {
          setErro(r.erro);
          router.refresh();
          return;
        }
        sacola.concluir(token, { ...lerDados(), nome: dados.nome, telefone, tipo, ...(tipo === "entrega" && { cidadeId, endereco: dados.endereco, bairro: dados.bairro, complemento: dados.complemento }) } as DadosCliente);
        if (r.url.startsWith("/")) router.push(r.url);
        else window.location.assign(r.url);
      } catch {
        setErro("Não conseguimos enviar. Confira sua internet e toque de novo em enviar.");
      }
    });
  }

  const pagar = (
    <div className={erros.pagamento ? "bloco com-falta" : "bloco"}>
            <div className="opcoes" role="radiogroup" aria-label="Como você quer pagar?" aria-required aria-invalid={Boolean(erros.pagamento)} aria-describedby={erros.pagamento ? "falta-pagamento" : undefined}>
              {onlineAtivo && <Opcao Icone={Smartphone} nome="pagamento" marcado={pagamento === "online"} escolher={() => setPagamento("online")} titulo="Pagar agora pelo site" texto="Pix ou cartão, pelo Mercado Pago" />}
              <Opcao Icone={QrCode} nome="pagamento" marcado={pagamento === "pix"} escolher={() => setPagamento("pix")} titulo={nomePagamento("pix", tipo)} />
              <Opcao Icone={CreditCard} nome="pagamento" marcado={pagamento === "cartao"} escolher={() => setPagamento("cartao")} titulo={nomePagamento("cartao", tipo)} />
              <Opcao Icone={Banknote} nome="pagamento" marcado={pagamento === "dinheiro"} escolher={() => setPagamento("dinheiro")} titulo={nomePagamento("dinheiro", tipo)} />
            </div>
            {erros.pagamento && <p className="falta" id="falta-pagamento" role="alert">{erros.pagamento}</p>}
            {pagamento === "dinheiro" && <Campo nome="troco" titulo="Precisa de troco para quanto?" erros={erros} ajuda="Deixe vazio se não precisar." inputMode="decimal" placeholder={paraCampo((Math.floor(total / 5000) + 1) * 5000)} value={escrito.troco} onChange={escrever} />}
    </div>
  );
  const nomeTotal = !taxaCerta ? "Total sem a entrega" : entrega ? "Total com a entrega" : "Total";
  const botaoZap = (classe: string) => <a className={classe} href={zap} target="_blank" rel="noopener"><MessageCircle aria-hidden /> Pedir pelo WhatsApp</a>;
  const primeiraTela = passo === "sacola";
  const titulos: Record<Passo, string> = {
    sacola: "Sua sacola", entrega: escolheTipo || !entrega ? "Como você quer receber?" : "Onde vamos entregar?",
    dados: "Quem está pedindo?", pagamento: "Como você quer pagar?", conferir: "Confira seu pedido",
  };

  return (
    <main className="fechamento por-passos">
      <header>
        {situacao.aberta && (
          <div className="andamento">
            <p>Passo {numero} de {PASSOS.length}</p>
            <div aria-hidden>{PASSOS.map((p, i) => <span key={p} className={i < numero ? "feito" : undefined} />)}</div>
          </div>
        )}
        <Titulo passo={passo}>{titulos[passo]}</Titulo>
      </header>

      <form noValidate onSubmit={aoEnviar} onChange={(e) => {
        const { name } = e.target as unknown as HTMLInputElement;
        if (name in erros) setErros({ ...erros, [name]: false });
      }}>
        {passo === "sacola" && (
          <div className="bloco itens">
            {!situacao.aberta && <p className="aviso">A loja não está recebendo pedidos pelo site agora. {situacao.texto}.{zap && " Se quiser, combine pelo WhatsApp."}</p>}
            {devolver}
          <ul>
            {itens.map((i) => (
              <li key={i.produtoId}>
                <span className="mini">{i.produto && <Figura produto={i.produto} />}</span>
                <div>
                  <strong>{i.produto?.nome ?? "Produto indisponível"}</strong>
                  {i.problema ? <p className="problema">{i.problema}. Diminua ou retire.</p> : <p className="preco">{reais(i.produto!.preco * i.quantidade)}</p>}
                </div>
                <Quantidade valor={i.quantidade} mudar={(n) => { setErro(""); setRetirado(n < 1 ? { indice: i.indice, item: guardados[i.indice]!, nome: i.produto?.nome ?? "O produto" } : null); sacola.mudar(i.indice, n); }} nome={i.produto?.nome ?? "produto"} maximo={i.produto?.estoque ?? MAXIMO_POR_ITEM} permiteRetirar comPalavra />
              </li>
            ))}
          </ul>
            <Link href="/" className="mais">Adicionar mais alguma coisa</Link>
          {conta.faltamPicoles > 0 && <p className="ganhe">{conta.faltamPicoles === 1 ? "Leve mais 1 picolé" : `Leve mais ${conta.faltamPicoles} picolés`} e ganhe {promocoes.picoles_desconto}% de desconto em todos os picolés.</p>}
          {entrega && conta.faltaFrete > 0 && <p className="ganhe">Faltam {reais(conta.faltaFrete)} para a entrega ser grátis.</p>}
          </div>
        )}

        {passo === "entrega" && (
          <div className={erros.tipo ? "bloco com-falta" : "bloco"}>
            {(escolheTipo || !entrega) && <div className="opcoes lado-a-lado" role="radiogroup" aria-label="Como você quer receber?" aria-required aria-invalid={Boolean(erros.tipo)} aria-describedby={erros.tipo ? "falta-tipo" : undefined}>
              {retirada && <Opcao Icone={Store} nome="tipo" marcado={tipo === "retirada"} escolher={() => setTipo("retirada")} titulo="Buscar na loja" texto={comPrazo("Sem taxa", prazos.retirada)} />}
              {cidades.length > 0 && <Opcao Icone={Bike} nome="tipo" marcado={tipo === "entrega"} escolher={() => setTipo("entrega")} titulo="Receber em casa" texto={comPrazo(mesmaTaxa ? `Entrega ${emTaxa(cidades[0]!.taxa)}` : "A taxa depende da cidade", chega ? "" : prazos.entrega)} />}
            </div>}
            {erros.tipo && <p className="falta" id="falta-tipo" role="alert">{erros.tipo}</p>}
            {tipo === "retirada" && endereco && <p className="onde">Você busca em <b>{endereco}</b></p>}
            {entrega && (<>
              <fieldset className={erros.cidade ? "cidades com-falta" : "cidades"}>
                <legend>Em qual cidade?</legend>
                <div className="opcoes" role="radiogroup" aria-label="Em qual cidade?" aria-required aria-invalid={Boolean(erros.cidade)} aria-describedby={erros.cidade ? "falta-cidade" : undefined}>
                  {cidades.map((c) => <Opcao key={c.id} nome="cidade" marcado={cidadeId === c.id} escolher={() => setCidadeId(c.id)} titulo={c.nome} texto={mesmaTaxa ? undefined : emTaxa(c.taxa)} />)}
                </div>
                {erros.cidade && <p className="falta" id="falta-cidade" role="alert">{erros.cidade}</p>}
              </fieldset>
              <Campo nome="endereco" titulo="Rua e número" erros={erros} required maxLength={200} value={escrito.endereco} onChange={escrever} autoComplete="address-line1" placeholder="Exemplo: Rua das Flores, 120" />
              <Campo nome="bairro" titulo="Bairro" erros={erros} required maxLength={80} value={escrito.bairro} onChange={escrever} autoComplete="address-level3" />
              <label className="campo"><span>Complemento ou ponto de referência <small>(se tiver)</small></span><input name="complemento" maxLength={120} value={escrito.complemento} onChange={escrever} autoComplete="address-line2" placeholder="Apto 12, portão azul" /></label>
              {chega && (
                <fieldset className="cidades">
                  <legend>Quando você quer receber?</legend>
                  <div className="opcoes horarios-entrega" role="radiogroup" aria-label="Quando você quer receber?">
                    {saidas.map((s) => <Opcao key={s.de} nome="horario" marcado={s === chega} escolher={() => setEscolhida(s.de)} titulo={maiuscula(s.texto)} />)}
                  </div>
                </fieldset>
              )}
              {!chega && prazos.entrega && <p className="onde">A entrega demora cerca de {semQuebra(prazos.entrega)}.</p>}
            </>)}
          </div>
        )}

        {passo === "dados" && (
          <div className="bloco">
            {podeEntrar && <p>Já tem conta? <Link href="/entrar?para=sacola">Entre</Link> e preenchemos para você.</p>}
            <Campo nome="nome" titulo="Seu nome" erros={erros} required maxLength={80} value={escrito.nome} onChange={escrever} autoComplete="name" />
            <Campo nome="telefone" titulo="Seu telefone com DDD" erros={erros} ajuda="A loja usa só para falar sobre este pedido." type="tel" required value={telefone} onChange={(e) => setTelefone(formatarDigitando(e.target.value))} autoComplete="tel-national" inputMode="tel" placeholder="(19) 91234-5678" />
          </div>
        )}

        {passo === "pagamento" && pagar}

        {passo === "conferir" && (
          <div className="bloco conferir">
            <Parte titulo="Produtos" mudar={() => ir("sacola")}>
              <ul>{itens.map((i) => <li key={i.produtoId}><span>{i.quantidade}x {i.produto?.nome}</span><span>{reais((i.produto?.preco ?? 0) * i.quantidade)}</span></li>)}</ul>
            </Parte>
            <Parte titulo={entrega ? "Entrega" : "Buscar na loja"} mudar={() => ir("entrega")}>
              {entrega ? <p>{[escrito.endereco, escrito.bairro, cidade?.nome].filter(Boolean).join(", ")}{escrito.complemento && <><br />{escrito.complemento}</>}</p> : <p>{endereco}</p>}
              {entrega && chega && <p><b>Chega {chega.texto}</b></p>}
            </Parte>
            <Parte titulo="Seus dados" mudar={() => ir("dados")}><p>{escrito.nome}<br />{telefone}</p></Parte>
            {pagarNoFim || incompletos.includes("pagamento") ? <section><h2>Como você quer pagar?</h2>{pagar}</section> : (
              <Parte titulo="Pagamento" mudar={() => ir("pagamento")}><p>{pagamento === "online" ? "Agora, pelo site" : nomePagamento(pagamento!, tipo)}{pagamento === "dinheiro" && (trocoPara ? <><br />Troco para {reais(trocoPara)}</> : <><br />Sem troco</>)}</p></Parte>
            )}
            <details className="recado" open={Boolean(antes.observacao)}><summary>Deixar um recado para a loja</summary>
              <label className="campo"><span className="so-leitor">Recado para a loja</span><textarea name="observacao" value={escrito.observacao} onChange={escrever} rows={2} maxLength={300} placeholder="Exemplo: sem guardanapo" /></label>
            </details>
            <dl className="conta no-celular">{parcelas}</dl>
          </div>
        )}

        <div className="enviar">
          <div role="alert">{erro && <p className="aviso erro">{erro}</p>}</div>
          <p className="total"><span>{nomeTotal}</span><b className="preco">{reais(total)}</b></p>
          <div className="botoes">
            {!primeiraTela && <button type="button" className="botao claro grande" disabled={enviando} onClick={voltar}><ArrowLeft aria-hidden /> Voltar</button>}
            {situacao.aberta
              ? <button className="botao grande seguir" disabled={enviando}>{enviando ? "Enviando…" : passo !== "conferir" ? "Continuar" : pagamento === "online" ? "Enviar e pagar" : "Enviar pedido"}</button>
              : zap && botaoZap("botao zap grande seguir")}
          </div>
        </div>
      </form>

      <aside aria-label="Resumo da compra">
        <h2>Resumo</h2>
        {!primeiraTela && passo !== "conferir" && <ul>{itens.map((i) => <li key={i.produtoId}><span>{i.quantidade}x {i.produto?.nome}</span><span>{reais((i.produto?.preco ?? 0) * i.quantidade)}</span></li>)}</ul>}
        <dl className="conta">{parcelas}<div className="total"><dt>{taxaCerta ? "Total" : nomeTotal}</dt><dd>{reais(total)}</dd></div></dl>
      </aside>

      {zap && situacao.aberta && primeiraTela && <p className="pelo-zap">Prefere conversar? {botaoZap("")}</p>}
    </main>
  );
}

/** Passo novo começa do alto, e o leitor de tela lê o título dele. */
function Titulo({ passo, children }: { passo: Passo; children: string }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const mostrado = useRef(passo);
  useEffect(() => {
    if (mostrado.current === passo) return;
    mostrado.current = passo;
    window.scrollTo({ top: 0, behavior: "instant" });
    titulo.current?.focus({ preventScroll: true });
  }, [passo]);
  return <h1 ref={titulo} tabIndex={-1}>{children}</h1>;
}

/** Um pedaço do resumo, com o atalho para corrigir. */
const Parte = ({ titulo, mudar, children }: { titulo: string; mudar: () => void; children: React.ReactNode }) => (
  <section>
    <header><h2>{titulo}</h2><button type="button" onClick={mudar} aria-label={`Mudar ${titulo.toLowerCase()}`}>Mudar</button></header>
    {children}
  </section>
);

const maiuscula = (t: string) => t[0]!.toUpperCase() + t.slice(1);

/** A segunda linha só existe quando a loja informou o tempo. */
const comPrazo = (texto: string, prazo: string) => (prazo ? <>{texto}<br />Cerca de {semQuebra(prazo)}</> : texto);

/** Os campos de cada passo, na ordem da tela: a primeira falta recebe o foco. */
const CAMPOS: Partial<Record<Passo, readonly Nome[]>> = { entrega: ["tipo", "cidade", "endereco", "bairro"], dados: ["nome", "telefone"], pagamento: ["pagamento", "troco"] };
type Nome = "tipo" | "cidade" | "endereco" | "bairro" | "nome" | "telefone" | "pagamento" | "troco";
type Erros = Partial<Record<Nome, string | false>>;

// crypto.randomUUID não existe em http (só no teste em rede local).
function novoToken() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
