"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, Bike, CreditCard, MessageCircle, QrCode, ShoppingBag, Smartphone, Store } from "lucide-react";
import { fazerPedido } from "@/app/(loja)/acoes";
import type { Produto } from "@/lib/cardapio";
import { lerReais, paraCampo, reais } from "@/lib/dinheiro";
import { faltaNoEndereco } from "@/lib/endereco";
import type { Cidade } from "@/lib/loja";
import { nomePagamento, type FormaPagamento, type Tipo } from "@/lib/pedido-tipos";
import { fazerConta, type Promocoes } from "@/lib/promocoes";
import { MAXIMO_POR_ITEM, type ItemSacola } from "@/lib/sacola-tipos";
import { formatarDigitando, lerTelefone } from "@/lib/telefone";
import { linkWhatsApp, textoSacola } from "@/lib/whatsapp";
import { semQuebra } from "@/lib/sem-quebra";
import { DesenhoProduto, Figura } from "../desenhos";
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
  useEffect(() => guardarRascunho({ ...escrito, telefone, tipo, cidadeId, pagamento }), [escrito, telefone, tipo, cidadeId, pagamento]);
  const [escolhida, setEscolhida] = useState("");
  const chega = saidas.find((s) => s.de === escolhida) ?? saidas[0]; // se o horário escolhido fechou, vale o próximo
  const [retirado, setRetirado] = useState<{ indice: number; item: ItemSacola; nome: string } | null>(null);
  const [erro, setErro] = useState("");
  const [erros, setErros] = useState<Erros>({});
  const [guia, setGuia] = useState(-1);
  const [enviando, enviar] = useTransition();
  const levado = useRef(-1);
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
    tipo: !tipo && (escolheTipo ? "Escolha buscar na loja ou receber em casa." : "O site ainda não está recebendo pedidos."),
    cidade: entrega && !cidade && "Escolha a cidade.",
    endereco: entrega && (faltaNoEndereco(escrito.endereco) ?? false),
    bairro: entrega && curto("bairro", 2) && "Escreva o bairro.",
    nome: curto("nome", 2) && "Escreva seu nome.",
    telefone: !lerTelefone(telefone) && (telefone ? "Faltam números. Escreva o DDD e o telefone inteiro." : "Escreva seu telefone com DDD."),
    pagamento: !pagamento && "Escolha como você quer pagar.",
    troco: pagamento === "dinheiro" && Boolean(escrito.troco) && (lido === null ? "Escreva só o valor. Exemplo: 50." : trocoPara !== null && trocoPara < total && `Escreva um valor maior que ${reais(total)}.`),
  };
  const escrever = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setEscrito({ ...escrito, [e.target.name]: e.target.value });
  const faltando = PASSOS.filter((passo) => passo.some((n) => faltas[n]));
  const comecou = [escolheTipo ? Boolean(tipo) : Boolean(cidade || escrito.endereco || escrito.bairro), Boolean(escrito.nome || telefone), Boolean(pagamento)];

  /** Primeiro toque em Continuar: diz o que fazer no passo, sem cara de erro. */
  const dica = (qual: number, texto: string) => guia === qual && faltando[0] === PASSOS[qual] && <p className="dica" role="status">{texto}</p>;

  /** Leva ao primeiro passo que falta. Só mostra erro no passo que a pessoa já começou, ou se ela insistir. */
  function continuar(form: HTMLFormElement) {
    const passo = faltando[0]!;
    const qual = PASSOS.indexOf(passo);
    const primeira = passo.find((n) => faltas[n])!;
    const cobrar = comecou[qual] || levado.current === qual;
    setErros(cobrar ? Object.fromEntries(passo.map((n) => [n, faltas[n]])) : {});
    setGuia(cobrar ? -1 : qual);
    levado.current = qual;
    const alvo = form.querySelector<HTMLElement>(`[name="${primeira}"]`);
    alvo?.focus({ preventScroll: true });
    ((!cobrar && alvo?.closest(".passo")) || alvo?.closest(".opcoes, .campo") || alvo)?.scrollIntoView({ block: cobrar ? "center" : "start" });
  }

  function aoEnviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    if (faltando.length) return continuar(e.currentTarget);
    const f = new FormData(e.currentTarget);
    const campo = (n: string) => String(f.get(n) ?? "");
    if (!tipo || !pagamento) return;
    const dados = {
      nome: campo("nome"), telefone: campo("telefone"), tipo, cidadeId, endereco: campo("endereco"), bairro: campo("bairro"), complemento: campo("complemento"),
      pagamento, trocoPara, observacao: campo("observacao"), totalVisto: total, entregaEscolhida: entrega ? chega?.de ?? null : null,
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

  return (
    <main className="fechamento">
      <h1>Sua sacola</h1>
      {!situacao.aberta && <p className="aviso">A loja não está recebendo pedidos pelo site agora. {situacao.texto}.</p>}

      <form noValidate onSubmit={aoEnviar} onChange={(e) => {
        const { name } = e.target as unknown as HTMLInputElement;
        if (name in erros) setErros({ ...erros, [name]: false });
      }}>
        <section className="passo itens" aria-label="Itens da sacola">
          {devolver}
          <ul>
            {itens.map((i) => (
              <li key={i.produtoId}>
                <span className="mini">{i.produto && <Figura produto={i.produto} />}</span>
                <div>
                  <strong>{i.produto?.nome ?? "Produto indisponível"}</strong>
                  {i.problema ? <p className="problema">{i.problema}. Diminua ou retire.</p> : <p className="preco">{reais(i.produto!.preco * i.quantidade)}</p>}
                </div>
                <Quantidade valor={i.quantidade} mudar={(n) => { setRetirado(n < 1 ? { indice: i.indice, item: guardados[i.indice]!, nome: i.produto?.nome ?? "O produto" } : null); sacola.mudar(i.indice, n); }} nome={i.produto?.nome ?? "produto"} maximo={i.produto?.estoque ?? MAXIMO_POR_ITEM} permiteRetirar comPalavra />
              </li>
            ))}
          </ul>
          {conta.faltamPicoles > 0 && <p className="ganhe">{conta.faltamPicoles === 1 ? "Leve mais 1 picolé" : `Leve mais ${conta.faltamPicoles} picolés`} e ganhe {promocoes.picoles_desconto}% de desconto em todos os picolés.</p>}
          {entrega && conta.faltaFrete > 0 && <p className="ganhe">Faltam {reais(conta.faltaFrete)} para a entrega ser grátis.</p>}
          <Link href="/" className="mais">Adicionar mais alguma coisa</Link>
        </section>

        <div className="passos">
          <fieldset className={erros.tipo ? "passo com-falta" : "passo"}>
            <legend><span>1</span> {escolheTipo || !entrega ? "Como você quer receber?" : "Onde vamos entregar?"}</legend>
            {escolheTipo ? !tipo && dica(0, "Toque em uma das opções para seguir.") : dica(0, "Escolha a cidade e escreva o endereço.")}
            {!escolheTipo && entrega && <p className="onde">{comPrazo(mesmaTaxa ? `Entrega ${emTaxa(cidades[0]!.taxa)}` : "A taxa depende da cidade", chega ? "" : prazos.entrega)}</p>}
            {(escolheTipo || !entrega) && <div className="opcoes lado-a-lado" role="radiogroup" aria-label="Como você quer receber?" aria-required aria-invalid={Boolean(erros.tipo)} aria-describedby={erros.tipo ? "falta-tipo" : undefined}>
              {retirada && <Opcao Icone={Store} nome="tipo" marcado={tipo === "retirada"} escolher={() => setTipo("retirada")} titulo="Buscar na loja" texto={comPrazo("Sem taxa", prazos.retirada)} />}
              {cidades.length > 0 && <Opcao Icone={Bike} nome="tipo" marcado={tipo === "entrega"} escolher={() => setTipo("entrega")} titulo="Receber em casa" texto={comPrazo(mesmaTaxa ? `Entrega ${emTaxa(cidades[0]!.taxa)}` : "A taxa depende da cidade", chega ? "" : prazos.entrega)} />}
            </div>}
            {erros.tipo && <p className="falta" id="falta-tipo" role="alert">{erros.tipo}</p>}
            {tipo === "retirada" && endereco && <p className="onde">Você busca em <b>{endereco}</b></p>}
            {tipo === "entrega" && (<>
              {chega && situacao.aberta && (<>
                <p className="previsao">Seu pedido chega <b>{chega.texto}</b></p>
                {saidas.length > 1 && <details className="recado"><summary>Escolher outro horário</summary>
                  <div className="opcoes" role="radiogroup" aria-label="Horário da entrega">
                    {saidas.map((s) => <Opcao key={s.de} nome="horario" marcado={s === chega} escolher={() => setEscolhida(s.de)} titulo={s.texto[0]!.toUpperCase() + s.texto.slice(1)} />)}
                  </div>
                </details>}
              </>)}
              {pedidoMinimo > 0 && <p className={conta.bruto < pedidoMinimo ? "aviso" : "onde"}>O pedido mínimo para entrega é {reais(pedidoMinimo)}, sem contar a taxa.</p>}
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
            </>)}
          </fieldset>

          <fieldset className="passo">
            <legend><span>2</span> Quem está pedindo?</legend>
            {podeEntrar && <p>Já tem conta? <Link href="/entrar?para=sacola">Entre</Link> e preenchemos para você.</p>}
            {dica(1, "Agora escreva seu nome e telefone.")}
            <Campo nome="nome" titulo="Seu nome" erros={erros} required maxLength={80} value={escrito.nome} onChange={escrever} autoComplete="name" />
            <Campo nome="telefone" titulo="Seu telefone com DDD" erros={erros} ajuda="A loja usa só para falar sobre este pedido." type="tel" required value={telefone} onChange={(e) => setTelefone(formatarDigitando(e.target.value))} autoComplete="tel-national" inputMode="tel" placeholder="(19) 91234-5678" />
          </fieldset>

          <fieldset className={erros.pagamento ? "passo com-falta" : "passo"}>
            <legend><span>3</span> Como você quer pagar?</legend>
            {!pagamento && dica(2, "Toque em uma das opções para seguir.")}
            <div className="opcoes" role="radiogroup" aria-label="Como você quer pagar?" aria-required aria-invalid={Boolean(erros.pagamento)} aria-describedby={erros.pagamento ? "falta-pagamento" : undefined}>
              {onlineAtivo && <Opcao Icone={Smartphone} nome="pagamento" marcado={pagamento === "online"} escolher={() => setPagamento("online")} titulo="Pagar agora pelo site" texto="Pix ou cartão, pelo Mercado Pago" />}
              <Opcao Icone={QrCode} nome="pagamento" marcado={pagamento === "pix"} escolher={() => setPagamento("pix")} titulo={nomePagamento("pix", tipo)} />
              <Opcao Icone={CreditCard} nome="pagamento" marcado={pagamento === "cartao"} escolher={() => setPagamento("cartao")} titulo={nomePagamento("cartao", tipo)} />
              <Opcao Icone={Banknote} nome="pagamento" marcado={pagamento === "dinheiro"} escolher={() => setPagamento("dinheiro")} titulo={nomePagamento("dinheiro", tipo)} />
            </div>
            {erros.pagamento && <p className="falta" id="falta-pagamento" role="alert">{erros.pagamento}</p>}
            {pagamento === "dinheiro" && <Campo nome="troco" titulo="Precisa de troco para quanto?" erros={erros} ajuda="Deixe vazio se não precisar." inputMode="decimal" placeholder={paraCampo((Math.floor(total / 5000) + 1) * 5000)} value={escrito.troco} onChange={escrever} />}
            <details className="recado" open={Boolean(antes.observacao)}><summary>Deixar um recado para a loja</summary>
              <label className="campo"><span className="so-leitor">Recado para a loja</span><textarea name="observacao" value={escrito.observacao} onChange={escrever} rows={2} maxLength={300} placeholder="Exemplo: sem guardanapo" /></label>
            </details>
          </fieldset>
          <dl className="passo conta no-celular">{parcelas}<div className="total"><dt>{taxaCerta ? "Total" : "Total sem a entrega"}</dt><dd>{reais(total)}</dd></div></dl>
        </div>

        <div className="enviar">
          <div role="alert">{erro && <p className="aviso erro">{erro}</p>}</div>
          <dl className="conta detalhe">{parcelas}</dl>
          <p className="total"><span>{taxaCerta ? "Total" : "Total sem a entrega"}</span><b className="preco">{reais(total)}</b></p>
          {situacao.aberta && faltando.length > 0 && <p className="faltam">{faltando.length === 1 ? "Falta 1 passo" : `Faltam ${faltando.length} passos`}</p>}
          {!situacao.aberta ? <p className="fechada"><b>Não dá para enviar agora.</b> {situacao.texto}.</p> : <button className="botao grande largo" disabled={enviando || temProblema}>
            {enviando ? "Enviando…" : faltando.length ? "Continuar" : pagamento === "online" ? "Enviar e pagar" : "Enviar pedido"}
          </button>}
        </div>
      </form>
      {zap && (
        <div className="pelo-zap">
          <p>{situacao.aberta ? "Prefere conversar? Mande a sacola pronta para a loja." : "Mande a sacola pelo WhatsApp e combine com a loja."}</p>
          <a className="botao zap" href={zap} target="_blank" rel="noopener"><MessageCircle aria-hidden /> Pedir pelo WhatsApp</a>
        </div>
      )}
    </main>
  );
}

/** A segunda linha só existe quando a loja informou o tempo. */
const comPrazo = (texto: string, prazo: string) => (prazo ? <>{texto}<br />Cerca de {semQuebra(prazo)}</> : texto);

/** Os três passos numerados, com os campos na ordem da tela: a primeira falta recebe o foco. */
const PASSOS = [["tipo", "cidade", "endereco", "bairro"], ["nome", "telefone"], ["pagamento", "troco"]] as const;
type Erros = Partial<Record<(typeof PASSOS)[number][number], string | false>>;

function Campo({ nome, titulo, ajuda, erros, ...resto }: { nome: keyof Erros; titulo: string; ajuda?: string; erros: Erros } & React.ComponentProps<"input">) {
  const erro = erros[nome];
  return (
    <label className={erro ? "campo com-falta" : "campo"}>
      <span>{titulo}</span>
      <input name={nome} aria-invalid={Boolean(erro)} aria-describedby={erro ? `falta-${nome}` : undefined} {...resto} />
      {erro ? <small className="falta" id={`falta-${nome}`} role="alert">{erro}</small> : ajuda && <small>{ajuda}</small>}
    </label>
  );
}

function Opcao({ nome, marcado, escolher, titulo, texto, Icone }: { nome: string; marcado: boolean; escolher: () => void; titulo: string; texto?: React.ReactNode; Icone?: typeof ShoppingBag }) {
  return (
    <label className={marcado ? "opcao marcado" : "opcao"}>
      <input type="radio" name={nome} checked={marcado} onChange={escolher} required />
      {Icone && <Icone aria-hidden />}
      <span><strong>{titulo}</strong>{texto && <small>{texto}</small>}</span>
    </label>
  );
}

// crypto.randomUUID não existe em http (só no teste em rede local).
function novoToken() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
