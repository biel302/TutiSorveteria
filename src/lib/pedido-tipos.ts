export type Status = "aguardando_pagamento" | "novo" | "preparando" | "pronto" | "concluido" | "cancelado";
export type Tipo = "retirada" | "entrega";
export type FormaPagamento = "online" | "dinheiro" | "cartao" | "pix";
export type Pedido = {
  id: number;
  token: string;
  criado_em: Date;
  nome: string;
  telefone: string;
  tipo: Tipo;
  bairro: string | null;
  endereco: string | null;
  observacao: string;
  subtotal: number;
  taxa_entrega: number;
  total: number;
  pagamento: FormaPagamento;
  troco_para: number | null;
  situacao_pagamento: "pendente" | "pago" | "devolvido";
  status: Status;
  itens: { nome: string; preco: number; quantidade: number; sabores: string[] }[];
};

export function nomeStatus(status: Status, tipo: Tipo): string {
  switch (status) {
    case "aguardando_pagamento": return "Aguardando pagamento";
    case "novo": return "Pedido recebido";
    case "preparando": return "Preparando";
    case "pronto": return tipo === "entrega" ? "Saiu para entrega" : "Pronto para retirar";
    case "concluido": return tipo === "entrega" ? "Entregue" : "Retirado";
    case "cancelado": return "Cancelado";
  }
}

export const NOME_PAGAMENTO: Record<FormaPagamento, string> = {
  online: "Pago pelo site",
  dinheiro: "Dinheiro",
  cartao: "Cartão na maquininha",
  pix: "Pix na hora",
};
