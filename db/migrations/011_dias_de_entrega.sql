-- Dias com entrega (0 = domingo), separados dos dias em que a loja abre.
alter table configuracao add column dias_entrega int[] not null default '{0,1,2,3,4,5,6}'
  constraint dias_da_semana check (dias_entrega <@ '{0,1,2,3,4,5,6}' and cardinality(dias_entrega) > 0);
