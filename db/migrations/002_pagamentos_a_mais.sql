-- Pagamento aprovado que não coube em nenhum pedido (pago duas vezes, valor errado): a loja precisa devolver.
create table pagamentos_a_mais (
  mp_id text primary key,
  pedido_id int not null references pedidos on delete cascade,
  valor int not null,
  devolvido boolean not null default false
);
alter table pagamentos_a_mais enable row level security;
