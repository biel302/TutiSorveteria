"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sql } from "@/lib/db";
import { lerInteiro, lerReais, precoEstranho, reais } from "@/lib/dinheiro";
import { salvarFoto } from "@/lib/fotos";
import { LINHAS } from "@/lib/linhas";
import { curta, lerLoja, listarCidades, pontoDeSaida, type Horario } from "@/lib/loja";
import type { Status } from "@/lib/pedido-tipos";
import { entregasEmAndamento, moverParada, mudarStatus, sairParaEntrega, voltarSaida } from "@/lib/pedidos";
import { MAXIMO_PARADAS, melhorOrdem } from "@/lib/rota";
import { criptografarSenha, validarSenha } from "@/lib/senha";
import { encerrarOutrasSessoes, entrar, exigirDono, exigirEquipe, sair } from "@/lib/sessao";
import { lerTelefone } from "@/lib/telefone";

/** `campo` é o nome do campo com problema: a tela leva a pessoa até ele. */
export type Resposta =
  | { erro: string; campo?: string; certo?: undefined; confirme?: undefined }
  | { certo: string; desfazer?: () => Promise<Resposta>; erro?: undefined; confirme?: undefined }
  /** Parece engano: nada foi salvo. Se a pessoa disser que está certo, o formulário volta com `confirmado`. */
  | { confirme: string; erro?: undefined; certo?: undefined };

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();
const numeroId = z.coerce.number().int().positive();
const idDoForm = (f: FormData) => (texto(f, "id") ? numeroId.parse(texto(f, "id")) : null);

export async function fazerLogin(f: FormData): Promise<Resposta> {
  const erro = await entrar(texto(f, "usuario"), String(f.get("senha") ?? ""));
  if (erro) return { erro };
  redirect("/painel");
}

export async function fazerLogout() {
  await sair();
  redirect("/painel/entrar");
}

// ---------- Pedidos ----------

export async function mudarPedido(id: number, de: Status, para: Status): Promise<Resposta> {
  await exigirEquipe();
  const mudou = await mudarStatus(numeroId.parse(id), de, para);
  refresh();
  return mudou ? { certo: "Pronto." } : { erro: "Outra pessoa já mexeu neste pedido. A tela foi atualizada." };
}

export async function sairComEntregas(ids: number[]): Promise<Resposta> {
  await exigirEquipe();
  const escolhidos = new Set(z.array(numeroId).parse(ids));
  if (!escolhidos.size) return { erro: "Marque pelo menos uma entrega." };
  if (escolhidos.size > MAXIMO_PARADAS) return { erro: `Leve até ${MAXIMO_PARADAS} entregas por vez. É o limite do Google Maps.` };
  const [loja, cidades, entregas] = await Promise.all([lerLoja(), listarCidades(), entregasEmAndamento()]);
  const { ordem } = await melhorOrdem(pontoDeSaida(loja), entregas.filter((p) => escolhidos.has(p.id)), cidades.map((c) => c.nome));
  const saiu = ordem.length === escolhidos.size && (await sairParaEntrega(ordem.map((p) => p.id)));
  refresh();
  return saiu ? { certo: ordem.length === 1 ? "Saiu 1 entrega." : `Saíram ${ordem.length} entregas.` } : { erro: "Uma das entregas mudou de etapa. A lista foi atualizada: confira e toque de novo." };
}

export async function desfazerSaida(ids: number[]): Promise<Resposta> {
  await exigirEquipe();
  const voltou = await voltarSaida(z.array(numeroId).max(MAXIMO_PARADAS).parse(ids));
  refresh();
  return voltou ? { certo: "As entregas voltaram para Prontas." } : { erro: "Uma das entregas já mudou de etapa. Volte uma por uma, em Mais opções." };
}

export async function mudarParada(id: number, sentido: "antes" | "depois"): Promise<Resposta> {
  await exigirEquipe();
  const mudou = await moverParada(numeroId.parse(id), sentido === "antes" ? "antes" : "depois");
  refresh();
  return mudou ? { certo: `${mudou.nome} agora é a parada ${mudou.lugar}.` } : { erro: "A rota mudou. A tela foi atualizada." };
}

export async function marcarDevolvido(id: number): Promise<Resposta> {
  await exigirEquipe();
  await sql`update pedidos set situacao_pagamento = 'devolvido' where id = ${numeroId.parse(id)} and status = 'cancelado' and situacao_pagamento = 'pago'`;
  refresh();
  return { certo: "Anotado." };
}

export async function marcarPagamentoDevolvido(mpId: string): Promise<Resposta> {
  await exigirEquipe();
  await sql`update pagamentos_a_mais set devolvido = true where mp_id = ${String(mpId)}`;
  refresh();
  return { certo: "Anotado." };
}

export async function pausarLoja(pausada: boolean): Promise<Resposta> {
  await exigirEquipe();
  await sql`update configuracao set pausada = ${Boolean(pausada)}`;
  refresh();
  return { certo: pausada ? "O site parou de receber pedidos." : "O site voltou a receber pedidos." };
}

// ---------- Estoque ----------

const MAXIMO_ESTOQUE = 100_000;

export async function somarEstoque(id: number, quanto: number): Promise<Resposta> {
  await exigirEquipe();
  const n = z.number().int().min(-100_000).max(100_000).parse(quanto);
  const [p] = await sql<{ nome: string; estoque: number }[]>`update produtos set estoque = greatest(0, estoque + ${n}) where id = ${numeroId.parse(id)} and estoque is not null returning nome, estoque`;
  refresh();
  return p ? { certo: `${p.nome}: agora tem ${p.estoque}.` } : { erro: "Este produto não está mais sendo contado." };
}

export async function contarEstoque(f: FormData): Promise<Resposta> {
  await exigirEquipe();
  const n = lerInteiro(texto(f, "estoque"));
  if (n === null) return { erro: "Escreva a quantidade em números. Exemplo: 12.", campo: "estoque" };
  if (n > MAXIMO_ESTOQUE) return { erro: "Este número é grande demais. Confira o que escreveu.", campo: "estoque" };
  const id = numeroId.parse(f.get("id"));
  const r = await sql.begin(async (tx): Promise<Resposta> => {
    const [p] = await tx<{ nome: string; estoque: number }[]>`select nome, estoque from produtos where id = ${id} and estoque is not null for update`;
    if (!p) return { erro: "Este produto não está mais sendo contado." };
    if (Math.abs(n - p.estoque) > 30 && !f.has("confirmado")) return { confirme: `${p.nome}: tinha ${p.estoque} e vai ficar com ${n}. Está certo?` };
    await tx`update produtos set estoque = ${n} where id = ${id}`;
    return { certo: `${p.nome}: agora tem ${n}.`, desfazer: somarEstoque.bind(null, id, p.estoque - n) };
  });
  refresh();
  return r;
}

// ---------- Cardápio ----------

export async function salvarProduto(f: FormData): Promise<Resposta> {
  await exigirDono();
  const id = idDoForm(f);
  const nome = texto(f, "nome");
  const preco = lerReais(texto(f, "preco"));
  const linha = z.enum(LINHAS).safeParse(texto(f, "linha"));
  const controla = f.get("controla") === "on";
  const estoque = lerInteiro(texto(f, "estoque"));
  const foto = f.get("foto");

  if (!linha.success) return { erro: "Escolha se é pote de sorvete, pote de açaí ou picolé.", campo: "linha" };
  if (!nome) return { erro: "Escreva o nome do produto.", campo: "nome" };
  if (preco === 0) return { erro: "O preço não pode ser zero.", campo: "preco" };
  if (preco === null && /^[\d.,]{7,}$/.test(texto(f, "preco"))) return { erro: "Este preço é grande demais. Confira o que escreveu.", campo: "preco" };
  if (!preco) return { erro: "Escreva o preço em números. Exemplo: 19,50.", campo: "preco" };
  // A tela só manda a quantidade quando a contagem está começando; depois disso, quem muda é a tela Estoque.
  if (controla && f.has("estoque") && (estoque === null || estoque > MAXIMO_ESTOQUE)) return { erro: "Escreva quantos você tem agora. Exemplo: 12.", campo: "estoque" };
  const [antes] = id ? await sql<{ preco: number }[]>`select preco from produtos where id = ${id}` : [];
  if (precoEstranho(preco, antes?.preco) && !f.has("confirmado")) return { confirme: antes ? `O preço era ${reais(antes.preco)} e vai ficar ${reais(preco)}. Está certo?` : `O preço vai ser ${reais(preco)}. Está certo?` };

  let salvo: number | null | undefined = id;
  const erro = await sql.begin(async (tx) => {
    let imagem: { imagem_id?: string | null } = f.get("tirar_foto") === "on" ? { imagem_id: null } : {};
    if (foto instanceof File && foto.size > 0) {
      const imagem_id = await salvarFoto(tx, foto);
      if (!imagem_id) return "Não conseguimos usar esta foto. Escolha uma foto JPG ou PNG.";
      imagem = { imagem_id };
    }
    const dados = { nome, preco, linha: linha.data, descricao: texto(f, "descricao"), ativo: f.get("ativo") === "on", ...imagem };
    const inicial = estoque ?? 0;
    // coalesce: salvar preço ou foto não pode desfazer as vendas que aconteceram enquanto a tela estava aberta.
    if (id) await tx`update produtos set ${tx(dados)}, estoque = ${controla ? tx`coalesce(estoque, ${inicial})` : null} where id = ${id}`;
    else [salvo] = (await tx<{ id: number }[]>`insert into produtos ${tx({ ...dados, estoque: controla ? inicial : null, posicao: 9999 })} returning id`).map((p) => p.id);
    // Fotos trocadas não servem mais.
    await tx`delete from imagens i where not exists (select 1 from produtos p where p.imagem_id = i.id)`;
    return null;
  });
  if (erro) return { erro };
  revalidatePath("/painel/cardapio");
  redirect(`/painel/cardapio?salvo=${salvo}${antes && antes.preco !== preco ? `&era=${antes.preco}` : ""}`);
}

export async function apagarProduto(id: number): Promise<void> {
  await exigirDono();
  await sql.begin(async (tx) => {
    await tx`delete from produtos where id = ${numeroId.parse(id)}`;
    await tx`delete from imagens i where not exists (select 1 from produtos p where p.imagem_id = i.id)`;
  });
  redirect("/painel/cardapio?apagado=1");
}

// ---------- Dados da loja ----------

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function salvarLoja(f: FormData): Promise<Resposta> {
  await exigirDono();
  const nome = texto(f, "nome");
  const zap = texto(f, "whatsapp");
  const whatsapp = zap ? lerTelefone(zap) : "";
  if (!nome) return { erro: "Escreva o nome da loja.", campo: "nome" };
  if (whatsapp === null) return { erro: "Escreva o WhatsApp com DDD. Exemplo: (19) 91234-5678.", campo: "whatsapp" };
  const instagram = texto(f, "instagram").replace(/^@|^https?:\/\/(www\.)?instagram\.com\//, "").replace(/[/?].*$/, "");
  await sql`update configuracao set ${sql({ nome, whatsapp, endereco: texto(f, "endereco"), instagram })}`;
  refresh();
  return { certo: "Dados da loja salvos." };
}

export async function salvarHorarios(f: FormData): Promise<Resposta> {
  await exigirDono();
  const horarios: Horario[] = [];
  for (let dia = 0; dia < 7; dia++) {
    if (f.get(`abre_dia_${dia}`) !== "on") { horarios.push(null); continue; }
    const abre = texto(f, `abre_${dia}`), fecha = texto(f, `fecha_${dia}`);
    if (!HORA.test(abre) || !HORA.test(fecha) || abre === fecha) return { erro: "Confira os horários: cada dia aberto precisa da hora de abrir e de fechar." };
    horarios.push([abre, fecha]);
  }
  await sql`update configuracao set horarios = ${sql.json(horarios)}`;
  refresh();
  return { certo: "Horários salvos." };
}

export async function salvarPedidoMinimo(f: FormData): Promise<Resposta> {
  await exigirDono();
  const minimo = lerReais(texto(f, "pedido_minimo") || "0");
  if (minimo === null) return { erro: "Escreva o pedido mínimo em números. Exemplo: 30.", campo: "pedido_minimo" };
  await sql`update configuracao set pedido_minimo = ${minimo}`;
  refresh();
  return { certo: minimo ? "Pedido mínimo salvo." : "Salvo: sem pedido mínimo." };
}

export async function salvarPrazos(f: FormData): Promise<Resposta> {
  await exigirDono();
  await sql`update configuracao set ${sql({ prazo_entrega: texto(f, "prazo_entrega").slice(0, 40) })}`;
  refresh();
  return { certo: "Tempo de espera salvo." };
}

export async function salvarRetirada(f: FormData): Promise<Resposta> {
  await exigirDono();
  const retirada = f.get("retirada") === "on";
  await sql`update configuracao set ${sql({ retirada, prazo_retirada: texto(f, "prazo_retirada").slice(0, 40) })}`;
  refresh();
  return { certo: retirada ? "Salvo: o cliente já pode buscar na loja." : "Salvo: o site só faz entrega." };
}

export async function salvarSaida(f: FormData): Promise<Resposta> {
  await exigirDono();
  const endereco_saida = texto(f, "endereco_saida").slice(0, 160);
  await sql`update configuracao set ${sql({ endereco_saida })}`;
  refresh();
  return { certo: endereco_saida ? "Ponto de saída salvo." : "Salvo: as entregas saem da loja." };
}

export async function salvarCidade(f: FormData): Promise<Resposta> {
  await exigirDono();
  const taxa = lerReais(texto(f, "taxa"));
  if (taxa === null) return { erro: "Escreva a taxa em números. Para entrega grátis, escreva 0.", campo: "taxa" };
  const certo = (nome: string) => ({ certo: `${nome}: entrega ${taxa ? `por ${reais(taxa)}` : "grátis"}.` });
  const id = idDoForm(f);
  if (id) {
    // O nome não muda aqui: digitar a taxa no campo errado trocava o nome da cidade no site.
    const [c] = await sql<{ nome: string }[]>`update cidades set taxa = ${taxa} where id = ${id} returning nome`;
    refresh();
    return c ? certo(c.nome) : { erro: "Esta cidade já saiu da lista." };
  }
  const nome = texto(f, "nome");
  if (!/\p{L}{2}/u.test(nome)) return { erro: "Escreva o nome da cidade.", campo: "nome" };
  if ((await sql`select 1 from cidades where nome = ${nome}`).length) return { erro: `${nome} já está na lista.`, campo: "nome" };
  await sql`insert into cidades (nome, taxa, posicao) select ${nome}, ${taxa}, coalesce(max(posicao), 0) + 1 from cidades`;
  refresh();
  return certo(nome);
}

export async function apagarCidade(id: number): Promise<Resposta> {
  await exigirDono();
  await sql`delete from cidades where id = ${numeroId.parse(id)}`;
  refresh();
  return { certo: "Cidade tirada da lista." };
}

export async function salvarJanela(f: FormData): Promise<Resposta> {
  await exigirDono();
  const [limite, de, ate] = [texto(f, "limite"), texto(f, "de"), texto(f, "ate")];
  if (![limite, de, ate].every((h) => HORA.test(h))) return { erro: "Escolha os três horários." };
  if (de >= ate) return { erro: "A entrega precisa terminar depois de começar.", campo: "ate" };
  if (limite > de) return { erro: "O último horário para pedir precisa ser antes de a entrega começar.", campo: "limite" };
  const id = idDoForm(f) ?? 0;
  if ((await sql`select 1 from janelas where de = ${de} and id <> ${id}`).length) return { erro: "Já existe uma entrega começando nesse horário.", campo: "de" };
  if (id) await sql`update janelas set ${sql({ limite, de, ate })} where id = ${id}`;
  else await sql`insert into janelas ${sql({ limite, de, ate })}`;
  refresh();
  return { certo: `Entrega das ${curta(de)} às ${curta(ate)}, para quem pedir até ${curta(limite)}.` };
}

export async function salvarPromocoes(f: FormData): Promise<Resposta> {
  await exigirDono();
  const ligada = (n: string) => f.get(n) === "on";
  const frete_gratis = ligada("tem_frete") ? lerReais(texto(f, "frete_gratis")) : null;
  if (ligada("tem_frete") && !frete_gratis) return { erro: "Escreva a partir de qual valor a entrega é grátis. Exemplo: 80.", campo: "frete_gratis" };
  const picoles_minimo = ligada("tem_picoles") ? lerInteiro(texto(f, "picoles_minimo")) : null;
  const picoles_desconto = ligada("tem_picoles") ? lerInteiro(texto(f, "picoles_desconto")) : null;
  if (ligada("tem_picoles") && (picoles_minimo === null || picoles_minimo < 2 || picoles_minimo > 60)) return { erro: "Escreva quantos picolés, de 2 a 60. Exemplo: 10.", campo: "picoles_minimo" };
  if (ligada("tem_picoles") && (picoles_desconto === null || picoles_desconto < 1 || picoles_desconto > 90)) return { erro: "Escreva o desconto de 1 a 90. Exemplo: 10.", campo: "picoles_desconto" };
  const brinde = ligada("tem_brinde") ? texto(f, "brinde").slice(0, 80) : "";
  if (ligada("tem_brinde") && !brinde) return { erro: "Escreva qual é o presente. Exemplo: Picolé à escolha.", campo: "brinde" };
  const brinde_pedidos = lerInteiro(texto(f, "brinde_pedidos") || "10");
  if (brinde_pedidos === null || brinde_pedidos < 1 || brinde_pedidos > 100) return { erro: "Escreva depois de quantos pedidos, de 1 a 100.", campo: "brinde_pedidos" };
  await sql`update configuracao set ${sql({ frete_gratis, picoles_minimo, picoles_desconto, brinde, brinde_pedidos })}`;
  refresh();
  return { certo: "Promoções salvas. O site já mostra." };
}

export async function salvarDiasDeEntrega(f: FormData): Promise<Resposta> {
  await exigirDono();
  const dias_entrega = [0, 1, 2, 3, 4, 5, 6].filter((d) => f.get(`dia_${d}`) === "on");
  if (!dias_entrega.length) return { erro: "Marque pelo menos um dia. Para parar as entregas, use Parar de receber, em Pedidos." };
  await sql`update configuracao set dias_entrega = ${dias_entrega}`;
  refresh();
  return { certo: "Dias de entrega salvos." };
}

export async function apagarJanela(id: number): Promise<Resposta> {
  await exigirDono();
  await sql`delete from janelas where id = ${numeroId.parse(id)}`;
  refresh();
  return { certo: "Horário tirado da lista." };
}

// ---------- Equipe ----------

export async function criarPessoa(f: FormData): Promise<Resposta> {
  await exigirDono();
  const nome = texto(f, "nome");
  const usuario = texto(f, "usuario").toLowerCase();
  const senha = String(f.get("senha") ?? "");
  if (!nome) return { erro: "Escreva o nome da pessoa.", campo: "nome" };
  if (!/^[a-z0-9._-]{3,30}$/.test(usuario)) return { erro: "O usuário deve ter 3 letras ou mais, sem espaço e sem acento. Exemplo: maria.", campo: "usuario" };
  const erro = validarSenha(senha);
  if (erro) return { erro, campo: "senha" };
  const r = await sql`
    insert into equipe ${sql({ nome, usuario, senha: await criptografarSenha(senha), dono: f.get("dono") === "on" })}
    on conflict (usuario) do nothing returning id`;
  if (!r.length) return { erro: "Já existe alguém com este usuário. Escolha outro.", campo: "usuario" };
  refresh();
  return { certo: `${nome} já pode entrar com o usuário "${usuario}".` };
}

export async function trocarSenha(f: FormData): Promise<Resposta> {
  await exigirDono();
  const id = numeroId.parse(f.get("id"));
  const senha = String(f.get("senha") ?? "");
  const erro = validarSenha(senha);
  if (erro) return { erro, campo: "senha" };
  await sql`update equipe set senha = ${await criptografarSenha(senha)} where id = ${id}`;
  await encerrarOutrasSessoes(id);
  return { certo: "Senha trocada. Os outros aparelhos vão pedir a senha nova." };
}

export async function apagarPessoa(id: number): Promise<Resposta> {
  const eu = await exigirDono();
  // Ninguém apaga a si mesmo: assim sempre sobra um dono.
  await sql`delete from equipe where id = ${numeroId.parse(id)} and id <> ${eu.id}`;
  refresh();
  return { certo: "Acesso retirado." };
}
