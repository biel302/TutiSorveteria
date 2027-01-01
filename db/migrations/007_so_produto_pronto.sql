-- O site vende só produto pronto, em três linhas: pote de sorvete, pote de açaí e picolé.
-- Montar copo, cascão e açaí é só na loja: saem os sabores, o número de sabores e as partes livres do cardápio.
alter table produtos add column linha text check (linha in ('sorvete', 'acai', 'picole'));
update produtos p set
  linha = case when p.desenho = 'picole' then 'picole' when p.nome ~* 'a[çc]a[íi]' then 'acai' else 'sorvete' end,
  -- O que era montado fica escondido, e a loja decide se apaga.
  ativo = p.ativo and p.max_sabores = 0 and p.desenho in ('pote', 'picole'),
  posicao = o.nova
from (select p.id, row_number() over (order by c.posicao, c.id, p.posicao, p.id) as nova
  from produtos p join categorias c on c.id = p.categoria_id) o
where o.id = p.id;
alter table produtos
  alter column linha set not null,
  drop column desenho, drop column max_sabores, drop column categoria_id;
drop table categorias;

-- Pedidos antigos continuam mostrando os sabores, agora dentro do nome do item.
update pedido_itens set nome = nome || ' (' || array_to_string(sabores, ' + ') || ')' where cardinality(sabores) > 0;
alter table pedido_itens drop column sabores;
drop table sabores;
