-- O estoque do site fica no ponto de saída das entregas, não na loja: por isso começa sem retirada.
alter table configuracao add column retirada boolean not null default false;
