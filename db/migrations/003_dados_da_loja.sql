-- Dados públicos do perfil da loja no Instagram. Não mexe no que já foi preenchido no painel.
update configuracao set
  whatsapp = '19982881378',
  endereco = 'Rua Campinas, 1596, Bela Vista IV, Cosmópolis, SP'
where whatsapp = '' and endereco = '';
