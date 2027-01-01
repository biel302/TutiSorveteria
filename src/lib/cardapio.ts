import { sql } from "./db.ts";
import type { Linha } from "./linhas.ts";

export type Produto = {
  id: number;
  linha: Linha;
  nome: string;
  descricao: string;
  preco: number;
  imagem_id: string | null;
  estoque: number | null;
  ativo: boolean;
};

export const listarProdutos = () => sql<Produto[]>`
  select id, linha, nome, descricao, preco, imagem_id, estoque, ativo from produtos order by posicao, id`;
