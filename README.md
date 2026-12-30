# Tutti Gelato

Site para o cliente pedir gelato (retirada, entrega ou WhatsApp, com pagamento pelo site) e painel para a equipe cuidar de pedidos, estoque, cardápio e vendas. Pode ser instalado no celular como aplicativo.

## Rodar no computador

Precisa de Node 22.18 ou mais novo e um Postgres.

```bash
npm install
cp .env.example .env        # ajuste DATABASE_URL
npm run db:migrate
npm run db:exemplo          # opcional: produtos da loja com preços inventados; deixa a loja pausada
npm run criar-dono          # cria o primeiro acesso ao painel
npm run dev
```

Loja em `http://localhost:3000`, painel em `http://localhost:3000/painel`.

Testes: crie um banco cujo nome termine em `_test`, defina `TEST_DATABASE_URL` e rode `npm run check`.

## Publicar

1. Crie um Postgres (por exemplo, no Supabase) e um site Node.js na hospedagem.
2. Configure as variáveis de `.env.example`. `SITE_URL` é o endereço final, com `https://`.
3. Build: `npm run build`. Início: `npm start`, que também aplica as migrações. Na Hostinger, que não usa o `npm start`, o build é `build:hospedagem`: aplica as migrações e depois compila.
4. Rode `npm run criar-dono` apontando para o banco de produção.
5. No painel, em **Loja**, preencha WhatsApp, endereço, horários e bairros. A tela lista o que falta.

### Ligar o pagamento pelo site

1. Em [Mercado Pago > Suas integrações](https://www.mercadopago.com.br/developers/panel/app), crie uma aplicação com Checkout Pro.
2. Copie o Access Token para `MP_ACCESS_TOKEN`.
3. Em Webhooks, cadastre `https://SEU-SITE/api/mercadopago` para o evento **Pagamentos** e copie a assinatura secreta para `MP_WEBHOOK_SECRET`.
4. Faça uma compra de teste com as credenciais de teste antes de usar as de produção.

Sem as duas variáveis, o site funciona e oferece só pagamento na retirada ou entrega.
