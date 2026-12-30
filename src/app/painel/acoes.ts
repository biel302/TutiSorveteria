"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { DESENHOS } from "@/lib/cardapio";
import { sql } from "@/lib/db";
import { lerReais, reais } from "@/lib/dinheiro";
import { salvarFoto } from "@/lib/fotos";
import { lerLoja, listarCidades, type Horario } from "@/lib/loja";
import type { Status } from "@/lib/pedido-tipos";
import { entregasEmAndamento, moverParada, mudarStatus, sairParaEntrega, voltarSaida } from "@/lib/pedidos";
import { MAXIMO_PARADAS, melhorOrdem } from "@/lib/rota";
import { criptografarSenha, validarSenha } from "@/lib/senha";
import { encerrarOutrasSessoes, entrar, exigirDono, exigirEquipe, sair } from "@/lib/sessao";
import { lerTelefone } from "@/lib/telefone";

/** `campo` é o nome do campo com problema: a tela leva a pessoa até ele. */
export type Resposta = { erro: string; campo?: string; certo?: undefined } | { certo: string; erro?: undefined };

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();
const numeroId = z.coerce.number().int().positive();
const idDoForm = (f: FormData) => (texto(f, "id") ? numeroId.parse(texto(f, "id")) : null);
const cor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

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
  const { ordem } = await melhorOrdem(loja.endereco, entregas.filter((p) => escolhidos.has(p.id)), cidades.map((c) => c.nome));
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

export async function somarEstoque(id: number, quanto: number): Promise<Resposta> {
  await exigirEquipe();
  const n = z.number().int().min(-1000).max(1000).parse(quanto);
  const [p] = await sql<{ nome: string; estoque: number }[]>`update produtos set estoque = greatest(0, estoque + ${n}) where id = ${numeroId.parse(id)} and estoque is not null returning nome, estoque`;
  refresh();
  return p ? { certo: `${p.nome}: agora ${p.estoque}.` } : { erro: "Este produto não está mais sendo contado." };
}

export async function contarEstoque(f: FormData): Promise<Resposta> {
  await exigirEquipe();
  const n = z.coerce.number().int().min(0).max(100_000).safeParse(texto(f, "estoque") || undefined);
  if (!n.success) return { erro: "Escreva a quantidade em números. Exemplo: 12.", campo: "estoque" };
  const [p] = await sql<{ nome: string }[]>`update produtos set estoque = ${n.data} where id = ${numeroId.parse(f.get("id"))} and estoque is not null returning nome`;
  refresh();
  return p ? { certo: `${p.nome}: ${n.data} anotados.` } : { erro: "Este produto não está mais sendo contado." };
}

export async function mudarSabor(id: number, disponivel: boolean): Promise<Resposta> {
  await exigirEquipe();
  const [s] = await sql<{ nome: string }[]>`update sabores set disponivel = ${Boolean(disponivel)} where id = ${numeroId.parse(id)} returning nome`;
  refresh();
  return s ? { certo: disponivel ? `${s.nome}: o site voltou a vender.` : `${s.nome}: o site parou de vender.` } : { erro: "Este sabor não existe mais." };
}

// ---------- Cardápio ----------

export async function salvarProduto(f: FormData): Promise<Resposta> {
  await exigirDono();
  const id = idDoForm(f);
  const nome = texto(f, "nome");
  const preco = lerReais(texto(f, "preco"));
  const desenho = z.enum(DESENHOS).parse(texto(f, "desenho"));
  const maxSabores = z.coerce.number().int().min(0).max(6).parse(texto(f, "max_sabores"));
  const controla = f.get("controla") === "on";
  const estoque = z.coerce.number().int().min(0).max(100_000).safeParse(texto(f, "estoque") || undefined);
  const foto = f.get("foto");
  const novaCategoria = texto(f, "nova_categoria");
  const categoria = numeroId.safeParse(texto(f, "categoria_id"));

  if (!nome) return { erro: "Escreva o nome do produto.", campo: "nome" };
  if (!preco) return { erro: "Escreva o preço em números. Exemplo: 19,50.", campo: "preco" };
  // A tela só manda a quantidade quando a contagem está começando; depois disso, quem muda é a tela Estoque.
  if (controla && f.has("estoque") && !estoque.success) return { erro: "Escreva quantos você tem agora. Exemplo: 12.", campo: "estoque" };
  if (!categoria.success && !novaCategoria) return { erro: "Escolha a parte do cardápio, ou escreva o nome de uma nova." };

  const erro = await sql.begin(async (tx) => {
    let imagem: { imagem_id?: string | null } = f.get("tirar_foto") === "on" ? { imagem_id: null } : {};
    if (foto instanceof File && foto.size > 0) {
      const imagem_id = await salvarFoto(tx, foto);
      if (!imagem_id) return "Não conseguimos usar esta foto. Escolha uma foto JPG ou PNG.";
      imagem = { imagem_id };
    }
    let categoria_id = categoria.data;
    if (novaCategoria) {
      const [c] = await tx<{ id: number }[]>`
        insert into categorias (nome, posicao) select ${novaCategoria}, coalesce(max(posicao) + 1, 0) from categorias returning id`;
      categoria_id = c!.id;
    }
    const dados = {
      nome, preco, desenho, categoria_id: categoria_id!, descricao: texto(f, "descricao"),
      max_sabores: maxSabores, ativo: f.get("ativo") === "on", ...imagem,
    };
    const inicial = estoque.data ?? 0;
    // coalesce: salvar preço ou foto não pode desfazer as vendas que aconteceram enquanto a tela estava aberta.
    if (id) await tx`update produtos set ${tx(dados)}, estoque = ${controla ? tx`coalesce(estoque, ${inicial})` : null} where id = ${id}`;
    else await tx`insert into produtos ${tx({ ...dados, estoque: controla ? inicial : null, posicao: 9999 })}`;
    // Fotos trocadas e categorias que ficaram sem produto não servem mais.
    await tx`delete from imagens i where not exists (select 1 from produtos p where p.imagem_id = i.id)`;
    await tx`delete from categorias c where not exists (select 1 from produtos p where p.categoria_id = c.id)`;
    return null;
  });
  if (erro) return { erro };
  revalidatePath("/painel/cardapio");
  redirect("/painel/cardapio?salvo=1");
}

export async function apagarProduto(id: number): Promise<void> {
  await exigirDono();
  await sql.begin(async (tx) => {
    await tx`delete from produtos where id = ${numeroId.parse(id)}`;
    await tx`delete from imagens i where not exists (select 1 from produtos p where p.imagem_id = i.id)`;
    await tx`delete from categorias c where not exists (select 1 from produtos p where p.categoria_id = c.id)`;
  });
  redirect("/painel/cardapio?apagado=1");
}

export async function salvarSabor(f: FormData): Promise<Resposta> {
  await exigirDono();
  const id = idDoForm(f);
  const dados = {
    nome: texto(f, "nome"),
    descricao: texto(f, "descricao"),
    cor: cor.parse(texto(f, "cor")),
    pedacos: f.get("mescla") === "on" && f.get("pedacos") === "on",
    cor_mescla: f.get("mescla") === "on" ? cor.parse(texto(f, "cor_mescla")) : null,
  };
  if (!dados.nome) return { erro: "Escreva o nome do sabor.", campo: "nome" };
  if (id) await sql`update sabores set ${sql(dados)} where id = ${id}`;
  else await sql`insert into sabores ${sql({ ...dados, posicao: 9999 })}`;
  redirect("/painel/cardapio?parte=sabores&salvo=1");
}

export async function apagarSabor(id: number): Promise<void> {
  await exigirDono();
  await sql`delete from sabores where id = ${numeroId.parse(id)}`;
  redirect("/painel/cardapio?parte=sabores&apagado=1");
}

// ---------- Dados da loja ----------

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
  const hora = /^([01]\d|2[0-3]):[0-5]\d$/;
  const horarios: Horario[] = [];
  for (let dia = 0; dia < 7; dia++) {
    if (f.get(`abre_dia_${dia}`) !== "on") { horarios.push(null); continue; }
    const abre = texto(f, `abre_${dia}`), fecha = texto(f, `fecha_${dia}`);
    if (!hora.test(abre) || !hora.test(fecha) || abre === fecha) return { erro: "Confira os horários: cada dia aberto precisa da hora de abrir e de fechar." };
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
  await sql`update configuracao set ${sql({ prazo_entrega: texto(f, "prazo_entrega").slice(0, 40), prazo_retirada: texto(f, "prazo_retirada").slice(0, 40) })}`;
  refresh();
  return { certo: "Tempo de espera salvo." };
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
