"use client";

import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { fazerPedido } from "@/app/(loja)/acoes";
import type { Produto, Sabor } from "@/lib/cardapio";
import { lerReais, reais } from "@/lib/dinheiro";
import type { Bairro } from "@/lib/loja";
import type { FormaPagamento, Tipo } from "@/lib/pedido-tipos";
import { MAXIMO_POR_ITEM } from "@/lib/sacola-tipos";
import { linkWhatsApp, textoSacola } from "@/lib/whatsapp";
import { DesenhoProduto } from "../desenhos";
import { Quantidade } from "./quantidade";
import { sacola, useSacola } from "./sacola-guardada";

type Props = {
  produtos: Produto[]; sabores: Sabor[]; bairros: Bairro[]; whatsapp: string; endereco: string;
  pedidoMinimo: number; situacao: { aberta: boolean; texto: string }; onlineAtivo: boolean;
};

const nada = () => () => {};

export function Fechamento({ produtos, sabores, bairros, whatsapp, endereco, pedidoMinimo, situacao, onlineAtivo }: Props) {
  const router = useRouter();
  const guardados = useSacola();
  const noNavegador = useSyncExternalStore(nada, () => true, () => false);
  const [tipo, setTipo] = useState<Tipo>("retirada");
  const [bairroId, setBairroId] = useState<number | null>(null);
  const [pagamento, setPagamento] = useState<FormaPagamento>(onlineAtivo ? "online" : "pix");
  const [erro, setErro] = useState("");
  const [enviando, enviar] = useTransition();
  const chave = useRef({ conteudo: "", token: "" });

  if (!noNavegador) return <main className="fechamento"><p>Abrindo a sacola…</p></main>;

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
        <h1>{enviando ? "Enviando seu pedido…" : "Sua sacola está vazia"}</h1>
        {!enviando && <Link href="/" className="botao">Ver os sabores de hoje</Link>}
      </main>
    );

  const subtotal = itens.reduce((s, i) => s + (i.produto?.preco ?? 0) * i.quantidade, 0);
  const taxa = tipo === "entrega" ? bairros.find((b) => b.id === bairroId)?.taxa ?? 0 : 0;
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
      nome: campo("nome"), telefone: campo("telefone"), tipo, bairroId, endereco: campo("endereco"),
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
        sacola.concluir(token);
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
      <ul className="itens">
        {itens.map((i) => (
          <li key={`${i.produtoId}-${i.sabores.join()}`} className={i.problema ? "com-problema" : undefined}>
            <span className="mini">{i.produto && <DesenhoProduto tipo={i.produto.desenho} sabores={i.escolhidos} />}</span>
            <div>
              <strong>{i.produto?.nome ?? "Produto indisponível"}</strong>
              {i.escolhidos.length > 0 && <p>{i.escolhidos.map((s) => s.nome).join(", ")}</p>}
              {i.problema ? <p className="problema">{i.problema}. Diminua ou retire.</p> : <p>{reais(i.produto!.preco * i.quantidade)}</p>}
            </div>
            <Quantidade valor={i.quantidade} mudar={(n) => sacola.mudar(i.indice, n)} nome={i.produto?.nome ?? "produto"} maximo={i.produto?.estoque ?? MAXIMO_POR_ITEM} permiteRetirar />
          </li>
        ))}
      </ul>

      {!situacao.aberta && <p className="aviso">A loja não está recebendo pedidos pelo site agora. {situacao.texto}.</p>}

      <form onSubmit={aoEnviar}>
        <fieldset className="opcoes">
          <legend>Como você quer receber?</legend>
          <Opcao nome="tipo" marcado={tipo === "retirada"} escolher={() => setTipo("retirada")} titulo="Vou buscar na loja" texto={endereco || "Sem taxa"} />
          {bairros.length > 0 && <Opcao nome="tipo" marcado={tipo === "entrega"} escolher={() => setTipo("entrega")} titulo="Quero receber em casa" texto={pedidoMinimo ? `Pedido mínimo de ${reais(pedidoMinimo)}` : "A taxa depende do bairro"} />}
        </fieldset>

        {tipo === "entrega" && (
          <div className="grupo">
            <label className="campo"><span>Bairro</span>
              <select required value={bairroId ?? ""} onChange={(e) => setBairroId(Number(e.target.value) || null)}>
                <option value="">Escolha o bairro</option>
                {bairros.map((b) => <option key={b.id} value={b.id}>{b.nome} (entrega {b.taxa ? reais(b.taxa) : "grátis"})</option>)}
              </select>
            </label>
            <label className="campo"><span>Rua, número e complemento</span>
              <input name="endereco" required maxLength={200} autoComplete="street-address" />
            </label>
          </div>
        )}

        <div className="grupo">
          <label className="campo"><span>Seu nome</span><input name="nome" required minLength={2} maxLength={80} autoComplete="name" /></label>
          <label className="campo"><span>Seu telefone com DDD</span><input name="telefone" type="tel" required autoComplete="tel-national" inputMode="tel" /><small>A loja usa só para falar sobre este pedido.</small></label>
        </div>

        <fieldset className="opcoes">
          <legend>Como você quer pagar?</legend>
          {onlineAtivo && <Opcao nome="pagamento" marcado={pagamento === "online"} escolher={() => setPagamento("online")} titulo="Pagar agora pelo site" texto="Pix ou cartão, pelo Mercado Pago" />}
          <Opcao nome="pagamento" marcado={pagamento === "pix"} escolher={() => setPagamento("pix")} titulo={`Pix na ${tipo}`} />
          <Opcao nome="pagamento" marcado={pagamento === "cartao"} escolher={() => setPagamento("cartao")} titulo={`Cartão na ${tipo}`} />
          <Opcao nome="pagamento" marcado={pagamento === "dinheiro"} escolher={() => setPagamento("dinheiro")} titulo={`Dinheiro na ${tipo}`} />
        </fieldset>
        <div className="grupo">
          {pagamento === "dinheiro" && <label className="campo"><span>Precisa de troco para quanto?</span><input name="troco" inputMode="decimal" /><small>Deixe vazio se não precisar.</small></label>}
          <label className="campo"><span>Algum recado para a loja?</span><textarea name="observacao" rows={2} maxLength={300} /><small>Opcional.</small></label>
        </div>

        <dl className="conta">
          <div><dt>Produtos</dt><dd>{reais(subtotal)}</dd></div>
          {tipo === "entrega" && <div><dt>Entrega</dt><dd>{bairroId ? reais(taxa) : "escolha o bairro"}</dd></div>}
          <div className="total"><dt>Total</dt><dd>{reais(total)}</dd></div>
        </dl>
        <div role="alert">{erro && <p className="aviso erro">{erro}</p>}</div>
        <button className="botao largo" disabled={enviando || temProblema || !situacao.aberta}>
          {enviando ? "Enviando…" : pagamento === "online" ? "Enviar pedido e pagar" : "Enviar pedido"}
        </button>
      </form>
      {zap && (
        <div className="pelo-zap">
          <p>Prefere conversar? Mande a sacola pronta para a loja.</p>
          <a className="botao zap largo" href={zap} target="_blank" rel="noopener"><MessageCircle aria-hidden /> Pedir pelo WhatsApp</a>
        </div>
      )}
    </main>
  );
}

function Opcao({ nome, marcado, escolher, titulo, texto }: { nome: string; marcado: boolean; escolher: () => void; titulo: string; texto?: string }) {
  return (
    <label className={marcado ? "opcao marcado" : "opcao"}>
      <input type="radio" name={nome} checked={marcado} onChange={escolher} />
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
