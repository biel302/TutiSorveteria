-- A entrega é cobrada por cidade, não por bairro. O bairro passa a fazer parte do endereço.
alter table bairros rename to cidades;
alter table cidades add column posicao int not null default 0; -- ordem em que o entregador passa
alter table cidades add unique (nome);
insert into cidades (nome, taxa, posicao)
  select v.* from (values ('Cosmópolis', 800, 1), ('Artur Nogueira', 800, 2), ('Holambra', 800, 3)) v
  where not exists (select 1 from cidades);

alter table pedidos rename column bairro to cidade;
alter table pedidos
  add column bairro text not null default '',
  add column complemento text not null default '',
  add column saiu_em timestamptz, -- pedidos da mesma saída têm a mesma hora
  add column parada int;

-- "Pronto" e "saiu para entrega" eram a mesma etapa. Agora o pedido pronto espera o entregador.
alter table pedidos drop constraint pedidos_status_check;
alter table pedidos add constraint pedidos_status_check
  check (status in ('aguardando_pagamento', 'novo', 'preparando', 'pronto', 'a_caminho', 'concluido', 'cancelado'));
update pedidos set status = 'a_caminho', saiu_em = now(), parada = id where tipo = 'entrega' and status = 'pronto';
alter table pedidos add constraint a_caminho_tem_parada
  check (status <> 'a_caminho' or (tipo = 'entrega' and saiu_em is not null and parada is not null));

-- Sabor com pedaços (flocos) é desenhado de outro jeito na vitrine.
alter table sabores add column pedacos boolean not null default false;
update sabores set pedacos = true where nome = 'Flocos';
