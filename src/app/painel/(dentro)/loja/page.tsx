import type { Metadata } from "next";
import { apagarBairro, salvarBairro, salvarLoja } from "../../acoes";
import { Acao } from "@/components/painel/acao";
import { Formulario } from "@/components/painel/formulario";
import { paraCampo } from "@/lib/dinheiro";
import { DIAS, lerLoja, listarBairros } from "@/lib/loja";
import { pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { exigirDono } from "@/lib/sessao";
import { mostrarTelefone } from "@/lib/telefone";

export const metadata: Metadata = { title: "Loja" };

export default async function PaginaLoja() {
  await exigirDono();
  const [loja, bairros] = await Promise.all([lerLoja(), listarBairros()]);
  const falta = [
    !loja.whatsapp && "Escrever o WhatsApp da loja. Sem ele, o botão de WhatsApp não aparece no site.",
    !loja.endereco && "Escrever o endereço, para o cliente saber onde buscar.",
    !bairros.length && "Cadastrar os bairros de entrega. Sem eles, o site só aceita retirada na loja.",
    !pagamentoOnlineAtivo() && "Ligar o Mercado Pago (feito por quem cuida do site). Sem ele, o cliente paga só na retirada ou entrega.",
  ].filter(Boolean);
  return (
    <>
      {falta.length > 0 && <div className="aviso"><h2>Ainda falta</h2><ul className="falta">{falta.map((f) => <li key={String(f)}>{f}</li>)}</ul></div>}
      <h1>Dados da loja</h1>
      <Formulario acao={salvarLoja} botao="Salvar dados da loja">
        <label className="campo"><span>Nome da loja</span><input name="nome" defaultValue={loja.nome} required maxLength={40} /></label>
        <label className="campo"><span>WhatsApp da loja, com DDD</span><input name="whatsapp" type="tel" defaultValue={mostrarTelefone(loja.whatsapp)} /></label>
        <label className="campo"><span>Endereço</span><input name="endereco" defaultValue={loja.endereco} maxLength={160} /></label>
        <label className="campo"><span>Instagram</span><input name="instagram" defaultValue={loja.instagram} autoCapitalize="none" /></label>
        <label className="campo"><span>Pedido mínimo para entrega, em reais</span><input name="pedido_minimo" defaultValue={paraCampo(loja.pedido_minimo)} inputMode="decimal" /><small>Escreva 0 para não ter mínimo.</small></label>
        <fieldset className="horarios">
          <legend>Horários</legend>
          <p>Marque os dias em que a loja abre. Fora do horário o site mostra o cardápio, mas não recebe pedidos.</p>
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

      <h1>Bairros de entrega</h1>
      <p>O cliente só consegue pedir entrega para os bairros desta lista.</p>
      <ul className="linhas">
        {bairros.map((b) => (
          <li key={b.id} className="bairro">
            <Formulario acao={salvarBairro} botao="Salvar" className="em-linha">
              <input type="hidden" name="id" value={b.id} />
              <label className="campo"><span>Bairro</span><input name="nome" defaultValue={b.nome} required /></label>
              <label className="campo"><span>Taxa</span><input name="taxa" defaultValue={paraCampo(b.taxa)} required inputMode="decimal" /></label>
            </Formulario>
            <Acao className="botao claro perigo-leve" acao={apagarBairro.bind(null, b.id)} pergunta={`Parar de entregar em ${b.nome}?`} confirmar="Sim, tirar da lista">Apagar</Acao>
          </li>
        ))}
      </ul>
      <h2>Novo bairro</h2>
      <Formulario acao={salvarBairro} botao="Adicionar bairro" className="em-linha" limpar>
        <label className="campo"><span>Bairro</span><input name="nome" required /></label>
        <label className="campo"><span>Taxa</span><input name="taxa" required inputMode="decimal" placeholder="8,00" /></label>
      </Formulario>
    </>
  );
}
