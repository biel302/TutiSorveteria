-- Quanto tempo a loja leva, escrito por ela ("40 a 60 minutos"). Vazio: o site não promete nada.
alter table configuracao
  add column prazo_entrega text not null default '' check (length(prazo_entrega) <= 40),
  add column prazo_retirada text not null default '' check (length(prazo_retirada) <= 40);
