import { sql } from "./db.ts";

export const DESENHOS = ["copo", "casquinha", "pote", "picole", "milkshake", "bebida"] as const;
export type Desenho = (typeof DESENHOS)[number];

export type Produto = {
  id: number;
  categoria_id: number;
  nome: string;
  descricao: string;
  preco: number;
  max_sabores: number;
  desenho: Desenho;
  imagem_id: string | null;
  estoque: number | null;
  ativo: boolean;
};
export type Sabor = { id: number; nome: string; descricao: string; cor: string; cor_mescla: string | null; pedacos: boolean; disponivel: boolean };
export type Categoria = { id: number; nome: string };

export const listarProdutos = () => sql<Produto[]>`
  select p.id, categoria_id, p.nome, descricao, preco, max_sabores, desenho, imagem_id, estoque, ativo
  from produtos p join categorias c on c.id = categoria_id
  order by c.posicao, c.id, p.posicao, p.id`;

export const listarSabores = () => sql<Sabor[]>`
  select id, nome, descricao, cor, cor_mescla, pedacos, disponivel from sabores order by posicao, id`;

export const listarCategorias = () => sql<Categoria[]>`select id, nome from categorias order by posicao, id`;
