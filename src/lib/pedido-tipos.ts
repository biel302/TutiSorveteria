export type Status = "aguardando_pagamento" | "novo" | "preparando" | "pronto" | "a_caminho" | "concluido" | "cancelado";
export type Tipo = "retirada" | "entrega";
export type FormaPagamento = "online" | "dinheiro" | "cartao" | "pix";
export type Pedido = {
  id: number;
  token: string;
  criado_em: Date;
  nome: string;
  telefone: string;
  tipo: Tipo;
  cidade: string | null;
  /** Rua e número. */
  endereco: string | null;
  bairro: string;
  complemento: string;
  observacao: string;
  subtotal: number;
  taxa_entrega: number;
  total: number;
  pagamento: FormaPagamento;
  troco_para: number | null;
  situacao_pagamento: "pendente" | "pago" | "devolvido";
  status: Status;
  saiu_em: Date | null;
  parada: number | null;
  itens: { nome: string; preco: number; quantidade: number; sabores: string[] }[];
};

export function nomeStatus(status: Status, tipo: Tipo): string {
  switch (status) {
    case "aguardando_pagamento": return "Aguardando pagamento";
    case "novo": return "Pedido recebido";
    case "preparando": return "Preparando";
    case "pronto": return tipo === "entrega" ? "Pronto, vai sair logo" : "Pronto para retirar";
    case "a_caminho": return "Saiu para entrega";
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
