import type { Metadata } from "next";
import { reais } from "@/lib/dinheiro";
import { exigirDono } from "@/lib/sessao";
import { maisVendidos, saboresMaisPedidos, vendasPorDia, type Dia } from "@/lib/vendas";

export const metadata: Metadata = { title: "Vendas" };
const dia = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" });

function Resumo({ titulo, dias }: { titulo: string; dias: Dia[] }) {
  const total = dias.reduce((s, d) => s + d.total, 0);
  const pedidos = dias.reduce((s, d) => s + d.pedidos, 0);
  return <div><dt>{titulo}</dt><dd>{reais(total)}</dd><dd>{pedidos} {pedidos === 1 ? "pedido" : "pedidos"}</dd></div>;
}

export default async function Vendas() {
  await exigirDono();
  const [dias, produtos, sabores] = await Promise.all([vendasPorDia(30), maisVendidos(30), saboresMaisPedidos(30)]);
  const semana = dias.slice(0, 7);
  const maior = Math.max(1, ...semana.map((d) => d.total));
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
        <table className="caixa por-dia">
          <caption>Os últimos 7 dias</caption>
          <thead className="so-leitor"><tr><th>Dia</th><th>Vendas</th><th>Total e pedidos</th></tr></thead>
          <tbody>{semana.map((d) => (
            <tr key={d.dia}>
              <th scope="row">{dia.format(new Date(d.dia)).replace(".", "")}</th>
              <td className="barra-venda" aria-hidden><span style={{ width: `${(d.total / maior) * 100}%` }} /></td>
              <td><b>{reais(d.total)}</b><small>{d.pedidos === 1 ? "1 pedido" : `${d.pedidos} pedidos`}</small></td>
            </tr>
          ))}</tbody>
        </table>
        <div className="mais-pedidos">
        <MaisPedidos titulo="Produtos mais vendidos em 30 dias" linhas={[...produtos]} />
        <MaisPedidos titulo="Sabores mais pedidos em 30 dias" linhas={[...sabores]} />
        </div>
      </div>
    </>
  );
}

function MaisPedidos({ titulo, linhas }: { titulo: string; linhas: { nome: string; quantidade: number }[] }) {
  return (
    <table className="caixa">
      <caption>{titulo}</caption>
      <tbody>
        {linhas.map((l) => <tr key={l.nome}><th scope="row">{l.nome}</th><td>{l.quantidade}</td></tr>)}
        {!linhas.length && <tr><td>Aparece aqui depois da primeira venda.</td></tr>}
      </tbody>
    </table>
  );
}
