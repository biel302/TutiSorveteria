"use client";

import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, Bike, CreditCard, MessageCircle, QrCode, ShoppingBag, Smartphone, Store } from "lucide-react";
import { fazerPedido } from "@/app/(loja)/acoes";
import type { Produto, Sabor } from "@/lib/cardapio";
import { lerReais, reais } from "@/lib/dinheiro";
import type { Cidade } from "@/lib/loja";
import type { FormaPagamento, Tipo } from "@/lib/pedido-tipos";
import { MAXIMO_POR_ITEM } from "@/lib/sacola-tipos";
import { formatarDigitando } from "@/lib/telefone";
import { linkWhatsApp, textoSacola } from "@/lib/whatsapp";
import { DesenhoProduto, Figura } from "../desenhos";
import { Quantidade } from "./quantidade";
import { lerDados, sacola, useSacola, type DadosCliente } from "./sacola-guardada";

type Props = {
  produtos: Produto[]; sabores: Sabor[]; cidades: Cidade[]; whatsapp: string; endereco: string;
  pedidoMinimo: number; situacao: { aberta: boolean; texto: string }; onlineAtivo: boolean;
};

const nada = () => () => {};

/** A sacola mora no navegador: o formulário só existe depois que ela pode ser lida. */
export function Fechamento(p: Props) {
  const noNavegador = useSyncExternalStore(nada, () => true, () => false);
  return noNavegador ? <Aberta {...p} /> : <main className="fechamento"><p>Abrindo a sacola…</p></main>;
}

function Aberta({ produtos, sabores, cidades, whatsapp, endereco, pedidoMinimo, situacao, onlineAtivo }: Props) {
  const router = useRouter();
  const guardados = useSacola();
  const [antes] = useState(lerDados);
  const [tipo, setTipo] = useState<Tipo>(cidades.length && antes.tipo === "entrega" ? "entrega" : "retirada");
  const [cidadeId, setCidadeId] = useState<number | null>(cidades.find((c) => c.id === antes.cidadeId)?.id ?? (cidades.length === 1 ? cidades[0]!.id : null));
  const [telefone, setTelefone] = useState(antes.telefone ?? "");
  const [pagamento, setPagamento] = useState<FormaPagamento>(onlineAtivo ? "online" : "pix");
  const [erro, setErro] = useState("");
  const [enviando, enviar] = useTransition();
  const chave = useRef({ conteudo: "", token: "" });

  const itens = guardados.map((g, indice) => {
    const produto = produtos.find((p) => p.id === g.produtoId);
    const escolhidos = g.sabores.map((id) => sabores.find((s) => s.id === id));
    const problema = !produto ? "Saiu do cardápio"
      : produto.estoque === 0 ? "Acabou"
      : escolhidos.some((s) => !s?.disponivel) ? "Um dos sabores acabou"
      : produto.estoque !== null && g.quantidade > produto.estoque ? `Só temos ${produto.estoque}` : null;
    return { ...g, indice, produto, escolhidos: escolhidos.filter((s) => s !== undefined), problema };
  });

  if (!itens.length)
    return (
      <main className="fechamento vazia">
        <DesenhoProduto tipo="casquinha" bolas={3} />
        <h1>{enviando ? "Enviando seu pedido…" : "Sua sacola está vazia"}</h1>
        {!enviando && <Link href="/" className="botao grande">Escolher um sorvete</Link>}
      </main>
    );

  const subtotal = itens.reduce((s, i) => s + (i.produto?.preco ?? 0) * i.quantidade, 0);
  const cidade = tipo === "entrega" ? cidades.find((c) => c.id === cidadeId) : undefined;
  const taxa = cidade?.taxa ?? 0;
  const mesmaTaxa = cidades.every((c) => c.taxa === cidades[0]!.taxa);
  const emTaxa = (t: number) => (t ? reais(t) : "grátis");
  const total = subtotal + taxa;
  const temProblema = itens.some((i) => i.problema);
  const zap = whatsapp && linkWhatsApp(whatsapp, textoSacola(itens.filter((i) => i.produto).map((i) => ({
    nome: i.produto!.nome, preco: i.produto!.preco, quantidade: i.quantidade, sabores: i.escolhidos.map((s) => s.nome),
  }))));

  function aoEnviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const campo = (n: string) => String(f.get(n) ?? "");
    const troco = campo("troco");
    const lido = lerReais(troco);
    const trocoPara = lido || null; // vazio ou 0: não precisa de troco
    if (troco && lido === null) return setErro("Escreva o valor do troco em números. Exemplo: 50.");
    const dados = {
      nome: campo("nome"), telefone: campo("telefone"), tipo, cidadeId, endereco: campo("endereco"), bairro: campo("bairro"), complemento: campo("complemento"),
      pagamento, trocoPara, observacao: campo("observacao"), totalVisto: total,
      itens: guardados.map(({ produtoId, sabores, quantidade }) => ({ produtoId, sabores, quantidade })),
    };
    // Reenviar o mesmo pedido (internet caiu, clique duplo) usa o mesmo token e não duplica.
    const conteudo = JSON.stringify(dados);
    if (chave.current.conteudo !== conteudo) chave.current = { conteudo, token: novoToken() };
    const { token } = chave.current;
    setErro("");
    enviar(async () => {
      try {
        const r = await fazerPedido({ ...dados, token });
        if (r.erro !== undefined) {
          setErro(r.erro);
          router.refresh();
          return;
        }
        sacola.concluir(token, { ...antes, nome: dados.nome, telefone, tipo, ...(tipo === "entrega" && { cidadeId, endereco: dados.endereco, bairro: dados.bairro, complemento: dados.complemento }) } as DadosCliente);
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

      <form onSubmit={aoEnviar}>
        <section className="passo itens" aria-label="Itens da sacola">
          <ul>
            {itens.map((i) => (
              <li key={`${i.produtoId}-${i.sabores.join()}`}>
                <span className="mini">{i.produto && (i.escolhidos.length ? <DesenhoProduto tipo={i.produto.desenho} sabores={i.escolhidos} /> : <Figura produto={i.produto} />)}</span>
                <div>
                  <strong>{i.produto?.nome ?? "Produto indisponível"}</strong>
                  {i.escolhidos.length > 0 && <p>{i.escolhidos.map((s) => s.nome).join(" e ")}</p>}
                  {i.problema ? <p className="problema">{i.problema}. Diminua ou retire.</p> : <p className="preco">{reais(i.produto!.preco * i.quantidade)}</p>}
                </div>
                <Quantidade valor={i.quantidade} mudar={(n) => sacola.mudar(i.indice, n)} nome={i.produto?.nome ?? "produto"} maximo={i.produto?.estoque ?? MAXIMO_POR_ITEM} permiteRetirar />
              </li>
            ))}
          </ul>
          <Link href="/" className="mais">Pôr mais alguma coisa</Link>
        </section>

        <div className="passos">
          <fieldset className="passo">
            <legend><span>1</span> Como você quer receber?</legend>
            <div className="opcoes lado-a-lado">
              <Opcao Icone={Store} nome="tipo" marcado={tipo === "retirada"} escolher={() => setTipo("retirada")} titulo="Buscar na loja" texto="Sem taxa" />
              {cidades.length > 0 && <Opcao Icone={Bike} nome="tipo" marcado={tipo === "entrega"} escolher={() => setTipo("entrega")} titulo="Receber em casa" texto={mesmaTaxa ? `Entrega ${emTaxa(cidades[0]!.taxa)}` : "A taxa depende da cidade"} />}
            </div>
            {tipo === "retirada" ? endereco && <p className="onde">Você busca em <b>{endereco}</b></p> : (<>
              {pedidoMinimo > 0 && <p className={subtotal < pedidoMinimo ? "aviso" : "onde"}>O pedido mínimo para entrega é {reais(pedidoMinimo)}, sem contar a taxa.</p>}
              <fieldset className="cidades">
                <legend>Em qual cidade?</legend>
                <div className="opcoes">
                  {cidades.map((c) => <Opcao key={c.id} nome="cidade" marcado={cidadeId === c.id} escolher={() => setCidadeId(c.id)} titulo={c.nome} texto={mesmaTaxa ? undefined : emTaxa(c.taxa)} />)}
                </div>
              </fieldset>
              <label className="campo"><span>Rua e número</span><input name="endereco" required minLength={5} maxLength={200} defaultValue={antes.endereco} autoComplete="address-line1" placeholder="Rua Campinas, 1596" /></label>
              <label className="campo"><span>Bairro</span><input name="bairro" required minLength={2} maxLength={80} defaultValue={antes.bairro} autoComplete="address-level3" /></label>
              <label className="campo"><span>Complemento ou ponto de referência <small>(se tiver)</small></span><input name="complemento" maxLength={120} defaultValue={antes.complemento} autoComplete="address-line2" placeholder="Apto 12, portão azul" /></label>
            </>)}
          </fieldset>

          <fieldset className="passo">
            <legend><span>2</span> Quem está pedindo?</legend>
            <label className="campo"><span>Seu nome</span><input name="nome" required minLength={2} maxLength={80} defaultValue={antes.nome} autoComplete="name" /></label>
            <label className="campo"><span>Seu telefone com DDD</span><input name="telefone" type="tel" required value={telefone} onChange={(e) => setTelefone(formatarDigitando(e.target.value))} autoComplete="tel-national" inputMode="tel" placeholder="(19) 91234-5678" /><small>A loja usa só para falar sobre este pedido.</small></label>
          </fieldset>

          <fieldset className="passo">
            <legend><span>3</span> Como você quer pagar?</legend>
            <div className="opcoes">
              {onlineAtivo && <Opcao Icone={Smartphone} nome="pagamento" marcado={pagamento === "online"} escolher={() => setPagamento("online")} titulo="Pagar agora pelo site" texto="Pix ou cartão, pelo Mercado Pago" />}
              <Opcao Icone={QrCode} nome="pagamento" marcado={pagamento === "pix"} escolher={() => setPagamento("pix")} titulo={`Pix na ${tipo}`} />
              <Opcao Icone={CreditCard} nome="pagamento" marcado={pagamento === "cartao"} escolher={() => setPagamento("cartao")} titulo={`Cartão na ${tipo}`} />
              <Opcao Icone={Banknote} nome="pagamento" marcado={pagamento === "dinheiro"} escolher={() => setPagamento("dinheiro")} titulo={`Dinheiro na ${tipo}`} />
            </div>
            {pagamento === "dinheiro" && <label className="campo"><span>Precisa de troco para quanto?</span><input name="troco" inputMode="decimal" placeholder="50,00" /><small>Deixe vazio se não precisar.</small></label>}
            <details className="recado"><summary>Deixar um recado para a loja</summary>
              <label className="campo"><span className="so-leitor">Recado para a loja</span><textarea name="observacao" rows={2} maxLength={300} placeholder="Exemplo: sem guardanapo" /></label>
            </details>
          </fieldset>
        </div>

        <div className="enviar">
          <div role="alert">{erro && <p className="aviso erro">{erro}</p>}</div>
          <dl className="conta">
            <div><dt>Produtos</dt><dd>{reais(subtotal)}</dd></div>
            {tipo === "entrega" && <div><dt>Entrega</dt><dd>{cidade || mesmaTaxa ? emTaxa(cidade?.taxa ?? cidades[0]!.taxa) : "escolha a cidade"}</dd></div>}
            <div className="total"><dt>{tipo === "entrega" && !cidade && !mesmaTaxa ? "Total sem a entrega" : "Total"}</dt><dd>{reais(subtotal + (cidade?.taxa ?? (tipo === "entrega" && mesmaTaxa ? cidades[0]!.taxa : 0)))}</dd></div>
          </dl>
          <button className="botao grande largo" disabled={enviando || temProblema || !situacao.aberta}>
            {enviando ? "Enviando…" : pagamento === "online" ? "Enviar e pagar" : "Enviar pedido"}
          </button>
        </div>
      </form>
      {zap && (
        <div className="pelo-zap">
          <p>Prefere conversar? Mande a sacola pronta para a loja.</p>
          <a className="botao zap" href={zap} target="_blank" rel="noopener"><MessageCircle aria-hidden /> Pedir pelo WhatsApp</a>
        </div>
      )}
    </main>
  );
}

function Opcao({ nome, marcado, escolher, titulo, texto, Icone }: { nome: string; marcado: boolean; escolher: () => void; titulo: string; texto?: string; Icone?: typeof ShoppingBag }) {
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
