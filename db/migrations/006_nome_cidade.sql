-- Nome de cidade tem letras: barra a taxa digitada no campo do nome.
alter table cidades add constraint cidade_tem_letras check (nome ~ '[[:alpha:]]{2}');
