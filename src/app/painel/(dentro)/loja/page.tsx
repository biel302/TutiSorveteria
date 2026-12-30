import type { Metadata } from "next";
import { apagarCidade, salvarCidade, salvarHorarios, salvarLoja, salvarPedidoMinimo } from "../../acoes";
import { Acao } from "@/components/painel/acao";
import { Formulario } from "@/components/painel/formulario";
import { Janela } from "@/components/painel/janela";
import { paraCampo, reais } from "@/lib/dinheiro";
import { DIAS, lerLoja, listarCidades, type Cidade } from "@/lib/loja";
import { pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { exigirDono } from "@/lib/sessao";
import { mostrarTelefone } from "@/lib/telefone";

export const metadata: Metadata = { title: "Loja" };

export default async function PaginaLoja() {
  await exigirDono();
  const [loja, cidades] = await Promise.all([lerLoja(), listarCidades()]);
  const falta = [
    !loja.whatsapp && "Escrever o WhatsApp da loja. Sem ele, o botão de WhatsApp não aparece no site.",
    !loja.endereco && "Escrever o endereço, para o cliente saber onde buscar e o entregador ter a rota.",
    !cidades.length && "Cadastrar as cidades de entrega. Sem elas, o site só aceita retirada na loja.",
    !pagamentoOnlineAtivo() && "Ligar o Mercado Pago (feito por quem cuida do site). Sem ele, o cliente paga só na retirada ou entrega.",
  ].filter(Boolean);
  return (
    <>
      <div className="cabeca">
        <h1>Loja</h1>
        <nav className="ir-para" aria-label="Partes desta tela"><a href="#dados">Dados</a><a href="#entrega">Entrega</a><a href="#horarios">Horários</a></nav>
      </div>
      {falta.length > 0 && <div className="aviso"><b>Ainda falta</b><ul className="falta">{falta.map((f) => <li key={String(f)}>{f}</li>)}</ul></div>}

      <section className="caixa" id="dados">
        <h2>Dados da loja</h2>
        <Formulario acao={salvarLoja} botao="Salvar dados">
          <label className="campo"><span>Nome da loja</span><input name="nome" defaultValue={loja.nome} required maxLength={40} /></label>
          <label className="campo"><span>WhatsApp da loja, com DDD</span><input name="whatsapp" type="tel" defaultValue={mostrarTelefone(loja.whatsapp)} /></label>
          <label className="campo"><span>Endereço</span><input name="endereco" defaultValue={loja.endereco} maxLength={160} /><small>Rua, número, bairro, cidade e estado. A rota das entregas sai daqui.</small></label>
          <label className="campo"><span>Instagram</span><input name="instagram" defaultValue={loja.instagram} autoCapitalize="none" /></label>
        </Formulario>
      </section>

      <section className="caixa" id="entrega">
        <h2>Cidades de entrega</h2>
        <p>O cliente só consegue pedir entrega nas cidades desta lista.</p>
        <ul className="linhas">
          {cidades.map((c) => (
            <li key={c.id}>
              <strong>{c.nome}</strong>
              <b>{c.taxa ? reais(c.taxa) : "Grátis"}</b>
              <Janela botao="Mudar" titulo={c.nome}>
                <Formulario acao={salvarCidade} botao="Salvar" className="na-janela"><CamposCidade cidade={c} /></Formulario>
                <Acao className="botao claro perigo-leve largo" acao={apagarCidade.bind(null, c.id)} pergunta={`Parar de entregar em ${c.nome}?`} confirmar="Sim, tirar da lista">Parar de entregar aqui</Acao>
              </Janela>
            </li>
          ))}
        </ul>
        <Janela botao="Incluir outra cidade" titulo="Nova cidade" className="botao">
          <Formulario acao={salvarCidade} botao="Incluir cidade" className="na-janela" limpar><CamposCidade /></Formulario>
        </Janela>
        <Formulario acao={salvarPedidoMinimo} botao="Salvar pedido mínimo">
          <label className="campo"><span>Pedido mínimo para entrega, em reais</span><input name="pedido_minimo" defaultValue={paraCampo(loja.pedido_minimo)} inputMode="decimal" /><small>Escreva 0 para não ter mínimo.</small></label>
        </Formulario>
      </section>

      <section className="caixa" id="horarios">
        <h2>Horários</h2>
        <p>Marque os dias em que a loja abre. Fora do horário o site mostra o cardápio, mas não recebe pedidos.</p>
        <Formulario acao={salvarHorarios} botao="Salvar horários">
          <fieldset className="horarios">
            <legend className="so-leitor">Horários</legend>
            {DIAS.map((d, i) => {
              const h = loja.horarios[i];
              return (
                <div key={d}>
                  <label className="marcar"><input type="checkbox" name={`abre_dia_${i}`} defaultChecked={Boolean(h)} /> {d}</label>
                  <label>das <input type="time" name={`abre_${i}`} defaultValue={h?.[0] ?? "13:00"} aria-label={`${d}, abre às`} /></label>
                  <label>às <input type="time" name={`fecha_${i}`} defaultValue={h?.[1] ?? "22:00"} aria-label={`${d}, fecha às`} /></label>
                </div>
              );
            })}
          </fieldset>
        </Formulario>
      </section>
    </>
  );
}

const CamposCidade = ({ cidade: c }: { cidade?: Cidade }) => (<>
  {c && <input type="hidden" name="id" value={c.id} />}
  <label className="campo"><span>Cidade</span><input name="nome" defaultValue={c?.nome} required maxLength={60} /></label>
  <label className="campo"><span>Taxa de entrega, em reais</span><input name="taxa" defaultValue={c ? paraCampo(c.taxa) : "8,00"} required inputMode="decimal" /><small>Escreva 0 para entrega grátis.</small></label>
</>);
