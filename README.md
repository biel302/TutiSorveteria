# Tutti Gelato

Site para o cliente pedir potes de sorvete, potes de açaí e picolés (entrega ou WhatsApp, e retirada na loja se o dono ligar em Loja > Entrega, com pagamento pelo site) e painel para a equipe cuidar de pedidos, entregas, estoque, cardápio e vendas.

São dois aplicativos instaláveis pelo navegador, no mesmo site: **Tutti Gelato** (cliente, em `/`) e **Tutti Equipe** (loja, em `/painel`).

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
5. No painel, em **Loja**, preencha WhatsApp, endereço, horários e cidades de entrega. A tela lista o que falta.

### Ligar o pagamento pelo site

1. Em [Mercado Pago > Suas integrações](https://www.mercadopago.com.br/developers/panel/app), crie uma aplicação com Checkout Pro.
2. Copie o Access Token para `MP_ACCESS_TOKEN`.
3. Em Webhooks, cadastre `https://SEU-SITE/api/mercadopago` para o evento **Pagamentos** e copie a assinatura secreta para `MP_WEBHOOK_SECRET`.
4. Faça uma compra de teste com as credenciais de teste antes de usar as de produção.

Sem as duas variáveis, o site funciona e oferece só pagamento ao receber.

### Horários de entrega

Em **Loja > Entrega** ficam as saídas do dia (de fábrica: 12h às 13h, para quem pede até 11h15; 18h às 19h, para quem pede até 17h15). O site recebe pedidos a qualquer hora e marca cada um para a próxima saída, nos dias marcados em **Dias de entrega** (podem ser dias em que a loja não abre). O horário combinado fica gravado no pedido. Sem nenhuma saída, volta a valer o horário da loja e a entrega sai quando o pedido fica pronto.

### Promoções

Em **Loja > Promoções**, tudo desligado de fábrica: entrega grátis a partir de um valor, desconto ao levar vários picolés e presente depois de N pedidos entregues. A conta fica em `src/lib/promocoes.ts` e vale a do servidor. O presente reconhece o cliente pelo telefone e vai no pedido seguinte.

### Conta do cliente

Opcional: dá para pedir sem conta. Entra com um código no e-mail ou com o Google, sem senha. Cada forma só aparece no site quando as suas variáveis existem (`.env.example`): `SMTP_URL` e `EMAIL_REMETENTE` para o e-mail; `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` para o Google, com `SITE_URL/entrar/google/volta` como URI de redirecionamento. Apagar a conta mantém os pedidos, que são o registro de venda da loja.

### Rota das entregas

Em **Entregas**, a equipe marca os pedidos prontos, o painel põe as paradas em ordem e abre o Google Maps com todas elas, terminando no ponto de saída. Ele fica em **Loja > Entrega** e só a equipe vê; vazio, vale o endereço da loja. São até 9 paradas por saída.

- Sem configurar nada, a ordem começa pela cidade do ponto de saída e segue a lista de cidades, depois bairro e rua. A equipe ajusta com Subir e Descer.
- Com `GOOGLE_MAPS_API_KEY`, o Google calcula a ordem mais curta. Crie a chave no Google Cloud, ative a **Routes API**, restrinja a chave a ela e defina um limite diário de uso. É cobrada por uso acima da cota gratuita. Se o Google falhar, vale a ordem por cidade.
- Os endereços das entregas, sem nome nem telefone, são enviados ao Google.
