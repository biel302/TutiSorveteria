create table categorias (
  id int generated always as identity primary key,
  nome text not null check (nome <> ''),
  posicao int not null default 0
);

create table imagens (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('image/jpeg', 'image/png', 'image/webp')),
  dados bytea not null
);

create table produtos (
  id int generated always as identity primary key,
  categoria_id int not null references categorias,
  nome text not null check (nome <> ''),
  descricao text not null default '',
  preco int not null check (preco > 0),                    -- centavos
  max_sabores int not null default 0 check (max_sabores between 0 and 6),
  desenho text not null default 'copo'
    check (desenho in ('copo', 'casquinha', 'pote', 'picole', 'milkshake', 'bebida')),
  imagem_id uuid references imagens on delete set null,
  estoque int check (estoque >= 0),                        -- null = não controla
  ativo boolean not null default true,
  posicao int not null default 0
);

create table sabores (
  id int generated always as identity primary key,
  nome text not null check (nome <> ''),
  descricao text not null default '',
  cor text not null check (cor ~ '^#[0-9a-fA-F]{6}$'),
  cor_mescla text check (cor_mescla ~ '^#[0-9a-fA-F]{6}$'),
  disponivel boolean not null default true,
  posicao int not null default 0
);

create table bairros (
  id int generated always as identity primary key,
  nome text not null check (nome <> ''),
  taxa int not null check (taxa >= 0)
);

create table pedidos (
  id int generated always as identity primary key,
  token uuid not null unique,
  criado_em timestamptz not null default now(),
  nome text not null,
  telefone text not null,
  tipo text not null check (tipo in ('retirada', 'entrega')),
  bairro text,
  endereco text,
  observacao text not null default '',
  subtotal int not null check (subtotal > 0),
  taxa_entrega int not null default 0 check (taxa_entrega >= 0),
  total int generated always as (subtotal + taxa_entrega) stored,
  pagamento text not null check (pagamento in ('online', 'dinheiro', 'cartao', 'pix')),
  troco_para int,
  situacao_pagamento text not null default 'pendente'
    check (situacao_pagamento in ('pendente', 'pago', 'devolvido')),
  mp_pagamento_id text,
  pagar_ate timestamptz,
  status text not null
    check (status in ('aguardando_pagamento', 'novo', 'preparando', 'pronto', 'concluido', 'cancelado')),
  check (tipo = 'retirada' or (bairro is not null and endereco is not null)),
  check (pagamento <> 'online' or pagar_ate is not null)
);
create index on pedidos (status);
create index on pedidos (criado_em);
create index on pedidos (telefone, criado_em);

-- Nome, preço e sabores são copiados: editar o cardápio não muda pedidos antigos.
create table pedido_itens (
  id int generated always as identity primary key,
  pedido_id int not null references pedidos on delete cascade,
  produto_id int references produtos on delete set null,
  nome text not null,
  preco int not null,
  quantidade int not null check (quantidade > 0),
  sabores text[] not null default '{}'
);
create index on pedido_itens (pedido_id);

create table configuracao (
  unica boolean primary key default true check (unica),
  nome text not null default 'Tutti Gelato',
  whatsapp text not null default '',
  endereco text not null default '',
  instagram text not null default 'tutti.gelato',
  pausada boolean not null default false,
  pedido_minimo int not null default 0 check (pedido_minimo >= 0),
  -- 7 posições, domingo = 0; null = fechado no dia
  horarios jsonb not null default '[["13:00","22:00"],null,["13:00","22:00"],["13:00","22:00"],["13:00","22:00"],["13:00","22:00"],["13:00","22:00"]]'
);
insert into configuracao default values;

create table equipe (
  id int generated always as identity primary key,
  usuario text not null unique check (usuario = lower(usuario) and usuario <> ''),
  nome text not null,
  senha text not null,
  dono boolean not null default false
);

create table sessoes (
  id text primary key,                                     -- sha256 do cookie
  equipe_id int not null references equipe on delete cascade,
  expira_em timestamptz not null
);

create table tentativas_login (
  chave text not null,
  em timestamptz not null default now()
);
create index on tentativas_login (chave, em);

-- Se o banco for o Supabase, a API pública dele não pode ler estas tabelas.
-- O site conecta como dono das tabelas, e o dono não passa por RLS.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = current_schema() loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
