-- Saídas do dia: quem pede até "limite" recebe entre "de" e "ate". Sem nenhuma linha, a entrega sai assim que fica pronta.
create table janelas (
  id int generated always as identity primary key,
  limite time not null,
  de time not null unique,
  ate time not null,
  constraint janela_em_ordem check (limite <= de and de < ate)
);
insert into janelas (limite, de, ate) values ('11:15', '12:00', '13:00'), ('17:15', '18:00', '19:00');

-- O horário combinado fica no pedido: mudar as saídas depois não muda o que já foi prometido.
alter table pedidos
  add column entrega_de timestamptz,
  add column entrega_ate timestamptz,
  add constraint horario_combinado_inteiro check ((entrega_de is null) = (entrega_ate is null) and (entrega_de is null or (entrega_de < entrega_ate and tipo = 'entrega')));
