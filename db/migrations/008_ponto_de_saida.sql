-- De onde saem as entregas. Vazio = da própria loja. Só a equipe vê.
alter table configuracao add column endereco_saida text not null default '';
