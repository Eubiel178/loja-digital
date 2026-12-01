# loja-digital-api

API REST da Loja Digital (catálogo de produtos digitais, cadastro/login, pedidos e pagamento real via Stripe, com confirmação por webhook assinado). Backend do projeto; o front-end vive em `loja-digital-web`, no mesmo monorepo.

Contrato completo dos endpoints: [`docs/api-contract.md`](docs/api-contract.md). Modelo de dados: [`docs/MER.md`](docs/MER.md). Arquitetura: [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).

## Stack

NestJS 12, TypeScript, TypeORM + PostgreSQL 16, JWT (cookie httpOnly), bcryptjs, class-validator, helmet, throttler, Swagger, Jest + supertest, SDK oficial `stripe`.

## Rodando localmente

Requisitos: Node 22+ para rodar (a imagem de produção usa `node:22-alpine`); Node 24 para os testes (Jest usa `require(esm)`, CI pinado em 24 — ver `.github/workflows/api-ci.yml`) e um PostgreSQL 16 acessível.

```bash
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm ci
npm run migration:run     # cria as tabelas
npm run start:dev         # http://localhost:3001/api
```

Swagger: http://localhost:3001/api/docs — health: http://localhost:3001/api/health

## Rodando com Docker Compose

```bash
docker compose up --build
```

Sobe `db` (postgres:16-alpine, volume `pgdata`, healthcheck) e `api` (porta 3001, só inicia com o banco saudável). Segredos podem ser sobrescritos por variáveis de ambiente (`JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`). As migrations rodam automaticamente na inicialização da API (`migrationsRun`, exceto em `NODE_ENV=test`). `npm run migration:run` serve só para aplicar manualmente em desenvolvimento.

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `NODE_ENV` | `development`, `test` ou `production` (em produção o cookie é `secure` e `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET`/`WEB_URL` passam a ser obrigatórias) |
| `PORT` | Porta HTTP (3001) |
| `DATABASE_URL` | Connection string do PostgreSQL |
| `JWT_SECRET` | Segredo de assinatura do JWT |
| `STRIPE_SECRET_KEY` | Chave secreta da Stripe (`sk_test_...` em teste) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret do endpoint de webhook (`whsec_...`) |
| `WEB_URL` | Base do front, usada para montar `success_url`/`cancel_url` do Checkout |
| `CORS_ORIGIN` | Origem permitida (web em `http://localhost:3000`) |

## Scripts

| Script | O que faz |
|---|---|
| `npm run start:dev` | Dev com watch |
| `npm run build` / `npm start` | Compila para `dist/` e executa |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Testes unitários (Jest) |
| `npm run test:e2e` | Testes e2e (exigem PostgreSQL via `DATABASE_URL`) |
| `npm run migration:run` | Aplica migrations TypeORM |

## Webhook de pagamento (Stripe)

A Stripe envia `POST /api/webhooks/stripe` com o evento `checkout.session.completed`, assinado no header `stripe-signature`. A assinatura é verificada com o SDK oficial (`stripe.webhooks.constructEvent`) sobre o **corpo bruto** da requisição. É idempotente: reenviar o mesmo evento, ou clicar em pagar duas vezes, não duplica cobrança nem altera um pedido já `paid`.

Pra testar localmente, sem expor nenhuma URL pública:

```bash
stripe login
stripe listen --events checkout.session.completed --forward-to localhost:3001/api/webhooks/stripe
```

O comando acima imprime um `whsec_...` (diferente do signing secret do dashboard) — cole em `STRIPE_WEBHOOK_SECRET` e reinicie a API. Depois, crie um pedido pela UI e pague com o cartão de teste `4242 4242 4242 4242`, ou simule só a assinatura com `stripe trigger checkout.session.completed` (isso não marca nenhum pedido real como pago, porque a sessão de teste do `trigger` não existe na tabela `payments`).

Assinatura inválida retorna 401.

## Decisões e limites

- Dinheiro em centavos inteiros; status do pedido apenas `pending` -> `paid`.
- Um pedido = um produto (sem carrinho). Evoluções em [`docs/MER.md`](docs/MER.md).
- Gateway de pagamento real (Stripe): Checkout Session hospedado + webhook assinado. Tabela `payments` separada guarda cada sessão/tentativa para auditoria.
- Sem refresh token nem revogação de JWT (expira em 7 dias; logout só limpa o cookie).
- Rate limit global simples (throttler em memória, por instância).
- Deploy em produção na Vercel: https://loja-digital-api.vercel.app (ver `docs/ARQUITETURA.md`).
