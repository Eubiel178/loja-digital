# loja-digital-api

API REST da Loja Digital (catálogo de produtos digitais, cadastro/login, pedidos e confirmação de pagamento via webhook). Backend do projeto; o front-end vive em `loja-digital-web` (repositório separado).

Contrato completo dos endpoints: [`docs/api-contract.md`](docs/api-contract.md). Modelo de dados: [`docs/MER.md`](docs/MER.md). Arquitetura: [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).

## Stack

NestJS 12, TypeScript, TypeORM + PostgreSQL 16, JWT (cookie httpOnly), bcryptjs, class-validator, helmet, throttler, Swagger, Jest + supertest.

## Rodando localmente

Requisitos: Node 22 e um PostgreSQL 16 acessível.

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

Sobe `db` (postgres:16-alpine, volume `pgdata`, healthcheck) e `api` (porta 3001, só inicia com o banco saudável). Segredos podem ser sobrescritos por variáveis de ambiente (`JWT_SECRET`, `WEBHOOK_SECRET`). As migrations rodam automaticamente na inicialização da API (`migrationsRun`, exceto em `NODE_ENV=test`). `npm run migration:run` serve só para aplicar manualmente em desenvolvimento.

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `NODE_ENV` | `development`, `test` ou `production` (em produção o cookie é `secure` e `simulate-payment` retorna 403) |
| `PORT` | Porta HTTP (3001) |
| `DATABASE_URL` | Connection string do PostgreSQL |
| `JWT_SECRET` | Segredo de assinatura do JWT |
| `WEBHOOK_SECRET` | Segredo do HMAC do webhook de pagamento |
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

## Webhook de pagamento (HMAC)

O gateway envia `POST /api/webhooks/payment` com `{"orderId": 1}` e o header `x-signature` = HMAC-SHA256 hex do **corpo bruto** com `WEBHOOK_SECRET`. É idempotente: repetir não altera um pedido já `paid`.

PowerShell:

```powershell
$secret = "dev-webhook-secret-change-me"
$body = '{"orderId":1}'
$hmac = [System.Security.Cryptography.HMACSHA256]::new([Text.Encoding]::UTF8.GetBytes($secret))
$sig = ($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes($body)) | ForEach-Object { $_.ToString("x2") }) -join ""
Invoke-RestMethod -Method Post -Uri http://localhost:3001/api/webhooks/payment `
  -ContentType "application/json" -Headers @{ "x-signature" = $sig } -Body $body
```

curl + openssl:

```bash
BODY='{"orderId":1}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -hex | awk '{print $NF}')
curl -X POST http://localhost:3001/api/webhooks/payment \
  -H "Content-Type: application/json" -H "x-signature: $SIG" -d "$BODY"
```

Assinatura inválida retorna 401; pedido inexistente, 404.

## Decisões e limites

- Dinheiro em centavos inteiros; status do pedido apenas `pending` -> `paid`.
- Um pedido = um produto (sem carrinho). Evoluções em [`docs/MER.md`](docs/MER.md).
- O gateway de pagamento é simulado (`simulate-payment` em dev e webhook assinado).
- Sem refresh token nem revogação de JWT (expira em 7 dias; logout só limpa o cookie).
- Rate limit global simples (throttler em memória, por instância).
- Deploy em nuvem é apenas roadmap (ver `docs/ARQUITETURA.md`).
