import { createTransport } from "nodemailer";

export const loginEmailAtivo = () => Boolean(process.env.SMTP_URL && process.env.EMAIL_REMETENTE);

export async function enviarCodigo(para: string, codigo: string, loja: string) {
  await createTransport(process.env.SMTP_URL).sendMail({
    from: { name: loja, address: process.env.EMAIL_REMETENTE! },
    to: { name: "", address: para },
    subject: `${codigo} é o seu código da ${loja}`,
    text: `Seu código para entrar na ${loja} é ${codigo}.\n\nEle vale por 10 minutos. Não passe este código para ninguém.\nSe não foi você que pediu, é só ignorar este e-mail.`,
  });
}
