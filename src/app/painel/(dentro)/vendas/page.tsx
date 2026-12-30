import type { Metadata } from "next";
import { reais } from "@/lib/dinheiro";
import { exigirDono } from "@/lib/sessao";
import { maisVendidos, saboresMaisPedidos, vendasPorDia, type Dia } from "@/lib/vendas";

export const metadata: Metadata = { title: "Vendas" };
const dia = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", timeZone: "UTC" });

function Resumo({ titulo, dias }: { titulo: string; dias: Dia[] }) {
  const total = dias.reduce((s, d) => s + d.total, 0);
  const pedidos = dias.reduce((s, d) => s + d.pedidos, 0);
  return <div><dt>{titulo}</dt><dd>{reais(total)}</dd><dd>{pedidos} {pedidos === 1 ? "pedido" : "pedidos"}</dd></div>;
}

export default async function Vendas() {
  await exigirDono();
  const [dias, produtos, sabores] = await Promise.all([vendasPorDia(30), maisVendidos(30), saboresMaisPedidos(30)]);
  return (
    <>
      <h1>Vendas pelo site</h1>
      <p>Não entram pedidos cancelados, vendas do balcão nem pedidos feitos pelo WhatsApp.</p>
      <dl className="totais">
        <Resumo titulo="Hoje" dias={dias.slice(0, 1)} />
        <Resumo titulo="Últimos 7 dias" dias={dias.slice(0, 7)} />
        <Resumo titulo="Últimos 30 dias" dias={[...dias]} />
      </dl>
      <div className="grade">
        <table>
          <caption>Dia a dia</caption>
          <thead><tr><th>Dia</th><th>Pedidos</th><th>Total</th></tr></thead>
          <tbody>{dias.slice(0, 7).map((d) => <tr key={d.dia}><th scope="row">{dia.format(new Date(d.dia))}</th><td>{d.pedidos}</td><td>{reais(d.total)}</td></tr>)}</tbody>
        </table>
        <MaisPedidos titulo="Produtos mais vendidos em 30 dias" linhas={[...produtos]} />
        <MaisPedidos titulo="Sabores mais pedidos em 30 dias" linhas={[...sabores]} />
      </div>
    </>
  );
}

function MaisPedidos({ titulo, linhas }: { titulo: string; linhas: { nome: string; quantidade: number }[] }) {
  return (
    <table>
      <caption>{titulo}</caption>
      <tbody>
        {linhas.map((l) => <tr key={l.nome}><th scope="row">{l.nome}</th><td>{l.quantidade}</td></tr>)}
        {!linhas.length && <tr><td>Aparece aqui depois da primeira venda.</td></tr>}
      </tbody>
    </table>
  );
}
