-- Conta do cliente, opcional. Sem senha: entra com código no e-mail ou com o Google.
create table clientes (
  id int generated always as identity primary key,
  email text not null unique check (email = lower(email)),
  google_id text unique,
  nome text not null default '',
  telefone text not null default '',
  cidade_id int references cidades on delete set null,
  endereco text not null default '',
  bairro text not null default '',
  complemento text not null default '',
  criado_em timestamptz not null default now()
);
create table sessoes_cliente (
  id text primary key, -- sha256 do cookie
  cliente_id int not null references clientes on delete cascade,
  expira_em timestamptz not null
);
create table codigos_cliente (
  id int generated always as identity primary key,
  email text not null,
  aparelho text not null, -- sha256 do endereço de internet, só para limitar abusos
  codigo text not null,   -- sha256 do código com o e-mail
  tentativas int not null default 0,
  usado boolean not null default false,
  criado_em timestamptz not null default now()
);
create index on codigos_cliente (email, criado_em);
-- Apagar a conta não apaga a venda, que a loja precisa guardar.
alter table pedidos add column cliente_id int references clientes on delete set null;
create index on pedidos (cliente_id);

-- Como na 001: a API pública do Supabase não pode ler as tabelas criadas depois dela.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = current_schema() loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
