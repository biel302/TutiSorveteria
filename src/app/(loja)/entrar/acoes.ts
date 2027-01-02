"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { acharOuCriar, apagarCliente, arrumarEmail, criarCodigo, usarCodigo } from "@/lib/cliente";
import { enviarCodigo, loginEmailAtivo } from "@/lib/email";
import { lerLoja } from "@/lib/loja";
import { conectarCliente, desconectarCliente, ipDoVisitante, lerCliente } from "@/lib/sessao-cliente";

type Resposta = { erro?: string };

export async function pedirCodigo(texto: string): Promise<Resposta> {
  const email = arrumarEmail(String(texto));
  if (!loginEmailAtivo()) return { erro: "A entrada por e-mail não está disponível." };
  if (!z.email().safeParse(email).success) return { erro: "Confira o e-mail. Exemplo: maria@gmail.com." };
  const codigo = await criarCodigo(email, await ipDoVisitante());
  if (!codigo) return { erro: "Já enviamos vários códigos. Procure no seu e-mail, também no lixo eletrônico, ou tente daqui a 15 minutos." };
  try {
    await enviarCodigo(email, codigo, (await lerLoja()).nome);
  } catch (e) {
    console.error("Falha ao enviar o código", e instanceof Error ? e.message : e);
    return { erro: "Não conseguimos enviar o e-mail. Tente de novo em alguns instantes." };
  }
  return {};
}

export async function entrarComCodigo(texto: string, codigo: string, para: string): Promise<Resposta> {
  const email = arrumarEmail(String(texto));
  if (!(await usarCodigo(email, String(codigo).replace(/\D/g, "")))) return { erro: "Código errado ou vencido. Confira os 6 números ou peça outro." };
  await conectarCliente(await acharOuCriar({ email }));
  redirect(para === "sacola" ? "/sacola" : "/conta");
}

export async function sairDaConta() {
  await desconectarCliente();
  redirect("/");
}

export async function apagarConta() {
  const c = await lerCliente();
  if (c) await apagarCliente(c.id);
  await desconectarCliente();
  redirect("/");
}
