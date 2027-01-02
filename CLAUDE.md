# Tutti Gelato

Site de pedidos da sorveteria e painel da equipe, em um único app Next.js com Postgres. Código, textos e nomes em português.

## Comandos

- `npm run check`: lint, tipos e testes. O CI roda isso e o build.
- Os testes apagam o banco de `TEST_DATABASE_URL` (o nome precisa terminar em `_test`).
- Mudança no banco: novo arquivo numerado em `db/migrations/`. Nunca edite uma migração já publicada.

## Onde fica cada coisa

- `src/lib/`: regras e banco. `pedidos.ts` é o único lugar que cria pedido, muda etapa, sai para entrega, mexe no estoque por causa de pedido e aplica pagamento. `janelas.ts` decide em qual horário de entrega o pedido cai. `promocoes.ts` faz a conta do pedido, para a tela e para o servidor. `passos.ts` decide a ordem dos passos da compra. `rota.ts` só decide a ordem das paradas e monta o link do mapa.
- A equipe entra por `sessao.ts`; o cliente, por `sessao-cliente.ts`. São contas separadas: uma nunca abre a outra.
- `src/app/(loja)/`: telas do cliente. `src/app/painel/`: telas da equipe; as ações ficam em `painel/acoes.ts`.
- `src/components/`: telas reutilizáveis, sem acesso ao banco (o lint barra).

## Regras do projeto

- O site vende só produto pronto, em três linhas fixas (`src/lib/linhas.ts`): pote de sorvete, pote de açaí e picolé. Montar copo, cascão ou açaí é só na loja.
- O site hoje só entrega, e o estoque do painel é o do ponto de saída das entregas, não o do balcão. A retirada se liga em Loja > Entrega.
- Dinheiro é sempre inteiro em centavos. Para ler ou mostrar, use `src/lib/dinheiro.ts`.
- Preço, taxa e total valem os do servidor; o que vem do navegador só serve para comparar.
- Pagamento só é confirmado consultando a API do Mercado Pago, nunca pelo corpo do aviso ou pela URL de volta.
- Toda página e ação do painel começa com `exigirEquipe()` ou `exigirDono()`.
- O painel é usado por pessoas de mais de 60 anos: letra grande, botão com palavra escrita (nunca só ícone), linguagem comum, confirmação antes de algo sem volta.
- Toda tela precisa ficar boa em celular (390), tablet em pé (820) e notebook (1366): olhe nas três larguras antes de publicar. Lista em uma coluna só; não divida em duas colunas o que tem ordem.
- O repositório é público: nada de senha, chave ou dado de cliente aqui.

## Como trabalhar

- Não mude comportamento visível ao usuário sem avisar. Ao final, rode lint, tipos e testes e mostre o resultado.
- Ao corrigir um bug ou receber uma correção do usuário: ache a causa raiz, busque outras ocorrências e proponha a proteção mais forte viável, nesta ordem: tipo ou restrição no banco que torne o erro impossível; regra de lint; teste automático no CI; regra escrita aqui. Se não valer a pena automatizar, diga por quê em uma frase.
- Antes de mudar mais de um módulo: verifique onde a responsabilidade deve ficar, se cria dependência nova, se já existe solução e qual é a forma mais simples.
- No resumo final, destaque decisões de arquitetura, trade-offs e riscos, em vez de descrever o diff.
