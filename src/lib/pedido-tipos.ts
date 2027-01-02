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
  /** Já com o desconto tirado. */
  subtotal: number;
  desconto: number;
  /** Produto que vai de presente neste pedido; vazio se não há. */
  brinde: string;
  taxa_entrega: number;
  total: number;
  pagamento: FormaPagamento;
  troco_para: number | null;
  situacao_pagamento: "pendente" | "pago" | "devolvido";
  status: Status;
  /** Horário de entrega combinado com o cliente. */
  entrega_de: Date | null;
  entrega_ate: Date | null;
  saiu_em: Date | null;
  parada: number | null;
  itens: { produto_id: number | null; nome: string; preco: number; quantidade: number }[];
};

export function nomeStatus(status: Status, tipo: Tipo): string {
  switch (status) {
    case "aguardando_pagamento": return "Aguardando pagamento";
    case "novo": return "Pedido recebido";
    case "preparando": return "Preparando";
    case "pronto": return tipo === "entrega" ? "Pronto para a entrega" : "Pronto para retirar";
    case "a_caminho": return "Saiu para entrega";
    case "concluido": return tipo === "entrega" ? "Entregue" : "Retirado";
    case "cancelado": return "Cancelado";
  }
}

/** O mesmo nome na hora de escolher, no acompanhamento e no WhatsApp. */
export const nomePagamento = (forma: FormaPagamento, tipo?: Tipo | null) => (forma === "online" ? "Pelo site" : `${{ dinheiro: "Dinheiro", cartao: "Cartão", pix: "Pix" }[forma]} ${tipo ? `na ${tipo}` : "ao receber"}`);
