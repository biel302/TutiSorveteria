import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SairDaConta } from "@/components/loja/sair-da-conta";
import { Topo } from "@/components/loja/topo";
import { pedidosDoCliente } from "@/lib/cliente";
import { reais } from "@/lib/dinheiro";
import { FUSO, lerLoja, listarCidades } from "@/lib/loja";
import { nomeStatus } from "@/lib/pedido-tipos";
import { lerCliente } from "@/lib/sessao-cliente";
import { mostrarTelefone } from "@/lib/telefone";

export const metadata: Metadata = { title: "Minha conta" };
const dia = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric" });

export default async function Conta() {
  const cliente = await lerCliente();
  if (!cliente) redirect("/entrar");
  const [loja, pedidos, cidades] = await Promise.all([lerLoja(), pedidosDoCliente(cliente.id), listarCidades()]);
  const endereco = [cliente.endereco, cliente.bairro, cidades.find((c) => c.id === cliente.cidade_id)?.nome, cliente.complemento].filter(Boolean).join(", ");
  return (
    <>
      <Topo nome={loja.nome} voltar="Ver produtos" />
      <main className="fechamento conta-cliente">
        <h1>{cliente.nome ? `Olá, ${cliente.nome.split(" ")[0]}!` : "Minha conta"}</h1>
        <section className="passo"><h2>Meus pedidos</h2>
          {pedidos.length ? <ul className="meus-pedidos">{pedidos.map((p) => (
            <li key={p.id}><Link href={`/pedido/${p.token}`}>Pedido {p.id}</Link><span>{dia.format(p.criado_em)}, {reais(p.total)}</span><b>{nomeStatus(p.status, p.tipo)}</b></li>
          ))}</ul> : <p>Os pedidos que você fizer com a conta aparecem aqui.</p>}
        </section>
        <section className="passo"><h2>Meus dados</h2>
          <p>{cliente.email}{cliente.telefone && <><br />{mostrarTelefone(cliente.telefone)}</>}{endereco && <><br />{endereco}</>}</p>
          <p>Para mudar o telefone ou o endereço, é só escrever o novo no próximo pedido.</p>
        </section>
        <SairDaConta />
      </main>
    </>
  );
}
