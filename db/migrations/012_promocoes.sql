-- Tudo começa desligado: quem decide valores e brinde é o dono, em Loja > Promoções.
alter table configuracao
  add column frete_gratis int check (frete_gratis > 0),
  add column picoles_minimo int check (picoles_minimo between 2 and 100),
  add column picoles_desconto int check (picoles_desconto between 1 and 90),
  add column brinde text not null default '' check (length(brinde) <= 80),
  add column brinde_pedidos int not null default 10 check (brinde_pedidos between 1 and 100),
  add constraint desconto_inteiro check ((picoles_minimo is null) = (picoles_desconto is null));

-- "subtotal" já vem com o desconto tirado; "desconto" serve para mostrar quanto foi. "brinde" guarda o que foi prometido neste pedido.
alter table pedidos
  add column desconto int not null default 0 check (desconto >= 0),
  add column brinde text not null default '';
