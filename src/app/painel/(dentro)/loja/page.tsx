import type { Metadata } from "next";
import { apagarCidade, apagarJanela, salvarCidade, salvarDiasDeEntrega, salvarHorarios, salvarJanela, salvarLoja, salvarPedidoMinimo, salvarPrazos, salvarPromocoes, salvarRetirada, salvarSaida } from "../../acoes";
import { Acao } from "@/components/painel/acao";
import { Formulario } from "@/components/painel/formulario";
import { Janela } from "@/components/painel/janela";
import { Partes } from "@/components/painel/partes";
import { RepetirHorario } from "@/components/painel/repetir-horario";
import { paraCampo, reais } from "@/lib/dinheiro";
import type { Janela as TJanela } from "@/lib/janelas";
import { curta, DIAS, lerLoja, listarCidades, type Cidade } from "@/lib/loja";
import { pagamentoOnlineAtivo } from "@/lib/mercadopago";
import { exigirDono } from "@/lib/sessao";
import { mostrarTelefone } from "@/lib/telefone";

export const metadata: Metadata = { title: "Loja" };

const PARTES = { dados: "Dados", entrega: "Entrega", promocoes: "Promoções", horarios: "Horários" };

export default async function PaginaLoja({ searchParams }: { searchParams: Promise<{ parte?: string }> }) {
  await exigirDono();
  const [loja, cidades, { parte }] = await Promise.all([lerLoja(), listarCidades(), searchParams]);
  const aqui = parte && parte in PARTES ? parte : "dados";
  const falta = [
    !loja.whatsapp && "Escrever o WhatsApp da loja. Sem ele, o botão de WhatsApp não aparece no site.",
    !loja.endereco && "Escrever o endereço, para o cliente saber onde fica a loja.",
    !cidades.length && "Cadastrar as cidades de entrega. Sem elas, o site não faz entrega.",
    ((!loja.prazo_entrega && !loja.janelas.length) || (loja.retirada && !loja.prazo_retirada)) && "Em Entrega, escrever quanto tempo o pedido demora. É a primeira dúvida do cliente.",
    !pagamentoOnlineAtivo() && "Ligar o Mercado Pago (feito por quem cuida do site). Sem ele, o cliente paga só quando recebe o pedido.",
  ].filter(Boolean);
  return (
    <>
      <div className="cabeca">
        <h1>Loja</h1>
        <Partes tela="/painel/loja" partes={PARTES} aqui={aqui} />
      </div>
      {falta.length > 0 && <div className="aviso"><b>Ainda falta</b><ul className="falta">{falta.map((f) => <li key={String(f)}>{f}</li>)}</ul></div>}

      {aqui === "dados" && <section className="caixa">
        <h2>Dados da loja</h2>
        <Formulario acao={salvarLoja} botao="Salvar dados">
          <label className="campo"><span>Nome da loja</span><input name="nome" defaultValue={loja.nome} required maxLength={40} /></label>
          <label className="campo"><span>WhatsApp da loja, com DDD</span><input name="whatsapp" type="tel" defaultValue={mostrarTelefone(loja.whatsapp)} /></label>
          <label className="campo"><span>Endereço</span><input name="endereco" defaultValue={loja.endereco} maxLength={160} /><small>Rua, número, bairro, cidade e estado. O cliente vê este endereço.</small></label>
          <label className="campo"><span>Instagram</span><input name="instagram" defaultValue={loja.instagram} autoCapitalize="none" /></label>
        </Formulario>
      </section>}

      {aqui === "entrega" && <section className="caixa">
        <h2>Cidades de entrega</h2>
        <p>O cliente só consegue pedir entrega nas cidades desta lista.</p>
        <ul className="linhas">
          {cidades.map((c) => (
            <li key={c.id}>
              <div><strong>{c.nome}</strong><small>Entrega {c.taxa ? reais(c.taxa) : "grátis"}</small></div>
              <Janela botao="Mudar taxa" titulo={c.nome} perigo={<Acao className="botao claro perigo-leve largo" acao={apagarCidade.bind(null, c.id)} pergunta={`Parar de entregar em ${c.nome}?`} confirmar="Sim, tirar da lista">Parar de entregar aqui</Acao>}>
                <Formulario acao={salvarCidade} botao="Salvar taxa" className="na-janela"><CamposCidade cidade={c} /></Formulario>
              </Janela>
            </li>
          ))}
        </ul>
        <Janela botao="Incluir outra cidade" titulo="Nova cidade" className="botao claro">
          <Formulario acao={salvarCidade} botao="Incluir cidade" className="na-janela" limpar><CamposCidade /></Formulario>
        </Janela>
      </section>}
      {aqui === "entrega" && <section className="caixa">
        <h2>Horários de entrega</h2>
        <p>{loja.janelas.length ? "O site recebe pedidos a qualquer hora e marca cada um para a próxima entrega." : "Sem horários marcados, a entrega sai assim que o pedido fica pronto."}</p>
        <ul className="linhas">
          {loja.janelas.map((j) => (
            <li key={j.id}>
              <div><strong>Das {curta(j.de)} às {curta(j.ate)}</strong><small>Para quem pedir até {curta(j.limite)}</small></div>
              <Janela botao="Mudar" titulo={`Entrega das ${curta(j.de)}`} perigo={<Acao className="botao claro perigo-leve largo" acao={apagarJanela.bind(null, j.id)} pergunta={`Parar de entregar das ${curta(j.de)} às ${curta(j.ate)}? Os pedidos já feitos não mudam.`} confirmar="Sim, tirar da lista">Parar de entregar neste horário</Acao>}>
                <Formulario acao={salvarJanela} botao="Salvar horário" className="na-janela"><CamposJanela janela={j} /></Formulario>
              </Janela>
            </li>
          ))}
        </ul>
        <Janela botao="Incluir outro horário" titulo="Novo horário de entrega" className="botao claro">
          <Formulario acao={salvarJanela} botao="Incluir horário" className="na-janela" limpar><CamposJanela /></Formulario>
        </Janela>
      </section>}
      {aqui === "entrega" && loja.janelas.length > 0 && <section className="caixa">
        <h2>Dias de entrega</h2>
        <p>Marque os dias com entrega. Pode ter entrega mesmo com a loja fechada.</p>
        <Formulario acao={salvarDiasDeEntrega} botao="Salvar dias">
          <div className="dias">{DIAS.map((d, i) => <label key={d} className="marcar"><input type="checkbox" name={`dia_${i}`} defaultChecked={loja.dias_entrega.includes(i)} /> {d[0]!.toUpperCase() + d.slice(1)}</label>)}</div>
        </Formulario>
      </section>}
      {aqui === "entrega" && <section className="caixa">
        <h2>De onde saem as entregas</h2>
        <Formulario acao={salvarSaida} botao="Salvar ponto de saída">
          <label className="campo"><span>Endereço de saída</span><input name="endereco_saida" defaultValue={loja.endereco_saida} maxLength={160} /><small>Rua, número, cidade e estado. A rota começa e termina aqui. O cliente não vê. Deixe vazio se as entregas saem da loja.</small></label>
        </Formulario>
      </section>}
      {aqui === "entrega" && !loja.janelas.length && <section className="caixa">
        <h2>Tempo de espera</h2>
        <Formulario acao={salvarPrazos} botao="Salvar tempo">
          <label className="campo"><span>Quanto tempo demora a entrega?</span><input name="prazo_entrega" defaultValue={loja.prazo_entrega} maxLength={40} placeholder="40 a 60 minutos" /><small>Aparece no site com “cerca de” na frente. Deixe vazio para não mostrar.</small></label>
        </Formulario>
      </section>}
      {aqui === "entrega" && <section className="caixa">
        <h2>Buscar na loja</h2>
        <p>{loja.retirada ? "Hoje o cliente pode pedir pelo site e buscar na loja." : "Hoje o site só faz entrega."}</p>
        <Formulario acao={salvarRetirada} botao="Salvar">
          <label className="marcar"><input type="checkbox" name="retirada" defaultChecked={loja.retirada} /> O cliente pode pedir pelo site e buscar na loja</label>
          <small>Só marque se os produtos do estoque do site estiverem na loja.</small>
          <label className="campo"><span>Quanto tempo demora para buscar na loja?</span><input name="prazo_retirada" defaultValue={loja.prazo_retirada} maxLength={40} placeholder="20 minutos" /></label>
        </Formulario>
      </section>}
      {aqui === "entrega" && <section className="caixa">
        <h2>Pedido mínimo</h2>
        <Formulario acao={salvarPedidoMinimo} botao="Salvar pedido mínimo">
          <label className="campo"><span>Pedido mínimo para entrega, em reais</span><input name="pedido_minimo" defaultValue={paraCampo(loja.pedido_minimo)} inputMode="decimal" /><small>Escreva 0 para não ter mínimo.</small></label>
        </Formulario>
      </section>}

      {aqui === "promocoes" && <section className="caixa">
        <h2>Promoções</h2>
        <p>Marque só o que quiser oferecer. O site avisa o cliente e faz a conta sozinho.</p>
        <Formulario acao={salvarPromocoes} botao="Salvar promoções" className="formulario promocoes">
          <fieldset>
            <label className="marcar"><input type="checkbox" name="tem_frete" defaultChecked={loja.frete_gratis !== null} /> Entrega grátis em compras maiores</label>
            <label className="campo"><span>A partir de quantos reais em produtos?</span><input name="frete_gratis" inputMode="decimal" defaultValue={loja.frete_gratis ? paraCampo(loja.frete_gratis) : ""} placeholder="80,00" /></label>
          </fieldset>
          <fieldset>
            <label className="marcar"><input type="checkbox" name="tem_picoles" defaultChecked={loja.picoles_minimo !== null} /> Desconto para quem leva vários picolés</label>
            <label className="campo"><span>A partir de quantos picolés?</span><input name="picoles_minimo" inputMode="numeric" defaultValue={loja.picoles_minimo ?? ""} placeholder="10" /><small>Pode misturar os sabores.</small></label>
            <label className="campo"><span>Desconto nos picolés, em %</span><input name="picoles_desconto" inputMode="numeric" defaultValue={loja.picoles_desconto ?? ""} placeholder="10" /></label>
          </fieldset>
          <fieldset>
            <label className="marcar"><input type="checkbox" name="tem_brinde" defaultChecked={Boolean(loja.brinde)} /> Presente para cliente fiel</label>
            <label className="campo"><span>Qual é o presente?</span><input name="brinde" maxLength={80} defaultValue={loja.brinde} placeholder="Picolé à escolha" /></label>
            <label className="campo"><span>Depois de quantos pedidos entregues?</span><input name="brinde_pedidos" inputMode="numeric" defaultValue={loja.brinde_pedidos} /><small>O presente vai no pedido seguinte, e a contagem recomeça. O site reconhece o cliente pelo telefone.</small></label>
          </fieldset>
        </Formulario>
      </section>}

      {aqui === "horarios" && <section className="caixa">
        <h2>Horários</h2>
        <p>Marque os dias em que a loja abre. {loja.janelas.length ? "Os dias de entrega ficam na parte Entrega." : "Fora do horário o site mostra o cardápio, mas não recebe pedidos."}</p>
        <Formulario acao={salvarHorarios} botao="Salvar horários">
          <fieldset className="horarios">
            <legend className="so-leitor">Horários</legend>
            {DIAS.map((d, i) => {
              const h = loja.horarios[i];
              return (
                <div key={d}>
                  <label className="marcar"><input type="checkbox" name={`abre_dia_${i}`} defaultChecked={Boolean(h)} /> {d[0]!.toUpperCase() + d.slice(1)}</label>
                  <label>das <Hora name={`abre_${i}`} defaultValue={h?.[0] ?? "13:00"} aria-label={`${d}, abre às`} /></label>
                  <label>às <Hora name={`fecha_${i}`} defaultValue={h?.[1] ?? "22:00"} aria-label={`${d}, fecha às`} /></label>
                </div>
              );
            })}
            <RepetirHorario />
          </fieldset>
        </Formulario>
      </section>}
    </>
  );
}

const CamposCidade = ({ cidade: c }: { cidade?: Cidade }) => (<>
  {c ? <input type="hidden" name="id" value={c.id} /> : <label className="campo"><span>Cidade</span><input name="nome" required maxLength={60} /></label>}
  <label className="campo"><span>Taxa de entrega, em reais</span><input name="taxa" data-foco={c && true} defaultValue={c ? paraCampo(c.taxa) : "8,00"} required inputMode="decimal" /><small>Escreva 0 para entrega grátis.</small></label>
</>);

const CamposJanela = ({ janela: j }: { janela?: TJanela }) => (<>
  {j && <input type="hidden" name="id" value={j.id} />}
  <label className="campo"><span>Entrega começa às</span><Hora name="de" defaultValue={j?.de ?? "15:00"} passo={15} /></label>
  <label className="campo"><span>Entrega termina às</span><Hora name="ate" defaultValue={j?.ate ?? "16:00"} passo={15} /></label>
  <label className="campo"><span>Receber pedidos até</span><Hora name="limite" defaultValue={j?.limite ?? "14:15"} passo={15} /><small>Quem pedir depois disso fica para a entrega seguinte.</small></label>
</>);

/** Lista de meia em meia hora, sempre em 24 horas: o campo de hora do celular pode vir em AM e PM. */
function Hora({ defaultValue: hora, passo = 30, ...resto }: { name: string; defaultValue: string; passo?: 15 | 30; "aria-label"?: string }) {
  const horas = Array.from({ length: 1440 / passo }, (_, i) => `${String(Math.floor((i * passo) / 60)).padStart(2, "0")}:${String((i * passo) % 60).padStart(2, "0")}`);
  return <select defaultValue={hora} {...resto}>{[...new Set([...horas, hora])].sort().map((h) => <option key={h}>{h}</option>)}</select>;
}
