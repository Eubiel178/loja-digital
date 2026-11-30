# Arquitetura - Loja Digital

Dois repositórios independentes: `loja-digital-web` (Next.js 16) e `loja-digital-api` (NestJS). Contrato em [`api-contract.md`](api-contract.md).

## 1. Contexto e containers

```mermaid
flowchart LR
    U["Usuário (navegador)"]
    subgraph WEB["loja-digital-web :3000"]
        N["Next.js web app (RSC + Client Components)"]
        RW["rewrites: /api/* para API_URL"]
    end
    subgraph API["loja-digital-api :3001"]
        A["NestJS API (/api, Swagger em /api/docs)"]
    end
    DB[("PostgreSQL 16")]
    GW["Gateway de pagamento (simulado)"]

    U -->|"HTTP + cookie access_token"| N
    N --- RW
    RW -->|"proxy same-origin"| A
    N -->|"Server Components: fetch com API_URL + cookie"| A
    A -->|"TypeORM"| DB
    GW -->|"POST /api/webhooks/payment + x-signature HMAC"| A
```

O navegador só fala com o web app; o cookie httpOnly fica no mesmo origin e o CORS não é necessário no fluxo normal (`CORS_ORIGIN` cobre acesso direto à API).

## 2. Módulos NestJS e camadas

```mermaid
flowchart TD
    M["AppModule (Config, TypeOrm, Throttler)"]
    M --> AU["AuthModule"]
    M --> US["UsersModule"]
    M --> PR["ProductsModule"]
    M --> OR["OrdersModule"]
    M --> WH["WebhooksModule"]
    M --> HE["HealthModule"]
    AU --> US
    OR --> PR
    WH --> OR
```

```mermaid
flowchart LR
    C["Controller (HTTP, DTOs, Swagger)"] --> S["Service (regras de negócio)"] --> R["Repository TypeORM (entities)"] --> DB[("PostgreSQL")]
```

Controller só valida e serializa; Service concentra regras (posse do pedido, idempotência); acesso a dados via repositórios TypeORM. O guard JWT lê o cookie; o webhook usa verificação HMAC do corpo bruto.

## 3. Sequências

### 3.1 Cadastro / login (cookie JWT)

```mermaid
sequenceDiagram
    participant B as Navegador
    participant W as Next (rewrites)
    participant A as API NestJS
    participant D as PostgreSQL
    B->>W: POST /api/auth/register {email, password}
    W->>A: proxy
    A->>D: INSERT users (password_hash bcrypt)
    A-->>W: 201 {id, email} + Set-Cookie access_token (httpOnly, 7d)
    W-->>B: 201 + cookie (same-origin)
    B->>W: GET /api/auth/me (cookie)
    W->>A: proxy com cookie
    A-->>B: 200 {id, email}
```

Login é análogo (`POST /api/auth/login`, 401 se credenciais inválidas); logout responde 204 e limpa o cookie.

### 3.2 Compra + webhook HMAC idempotente

```mermaid
sequenceDiagram
    participant B as Navegador
    participant A as API
    participant D as PostgreSQL
    participant G as Gateway (simulado)
    B->>A: POST /api/orders {productId} (cookie)
    A->>D: INSERT orders status=pending
    A-->>B: 201 {id, productId, status: pending}
    G->>A: POST /api/webhooks/payment {orderId} + x-signature
    A->>A: HMAC-SHA256(raw body, WEBHOOK_SECRET) confere?
    alt assinatura inválida
        A-->>G: 401
    else válida
        A->>D: UPDATE orders SET status=paid (se ainda pending)
        A-->>G: 200 {ok: true} (repetições também retornam 200)
    end
```

### 3.3 simulate-payment (somente fora de produção)

```mermaid
sequenceDiagram
    participant B as Navegador
    participant A as API
    participant D as PostgreSQL
    B->>A: POST /api/orders/:id/simulate-payment (cookie)
    alt NODE_ENV=production
        A-->>B: 403
    else pedido inexistente ou de outro usuário
        A-->>B: 404
    else
        A->>D: UPDATE orders SET status=paid
        A-->>B: 200 {id, status: paid}
    end
```

## 4. ADRs curtos

| # | Decisão | Motivo | Trade-off |
|---|---|---|---|
| 1 | Dois repositórios (web e API) | Deploy e ciclo de vida independentes; contrato explícito | Contrato precisa ser mantido em sincronia (`api-contract.md`) |
| 2 | JWT em cookie httpOnly + rewrites same-origin | JS do navegador não lê o token (mitiga XSS); sem CORS/credentials no fluxo normal | Sem revogação; depende do proxy do Next |
| 3 | TypeORM + migrations | Schema versionado e reprodutível; entidades tipadas | Migrations rodam fora da imagem de runtime |
| 4 | Webhook com HMAC-SHA256 do corpo bruto | Autentica o gateway sem sessão; idempotente | Segredo compartilhado; sem proteção contra replay (sem timestamp) |
| 5 | NestJS modular | Módulos coesos por domínio, DI e testes simples | Mais cerimônia que um app Express mínimo |

## 5. Segurança

- Senhas com bcrypt; mínimo de 8 caracteres.
- Cookie `access_token` httpOnly, `sameSite=lax`, `secure` em produção.
- `helmet`, validação de DTO e `@nestjs/throttler`.
- Comparação da assinatura HMAC em tempo constante.
- Autorização por posse: pedidos filtrados por `user_id` do token.
- `simulate-payment` desabilitado em produção.
- Segredos só por variáveis de ambiente (`.env` fora do git).
- Limites conhecidos: sem refresh/revogação de token, sem proteção CSRF além de `sameSite=lax`, throttler em memória.

## 6. Roadmap de infraestrutura (não implementado)

```mermaid
flowchart LR
    GH["GitHub Actions"] -->|"build + push da imagem"| REG["Registry"]
    REG --> EC2["EC2 (Docker: web + API)"]
    EC2 --> RDS[("RDS PostgreSQL")]
    EC2 --> S3["S3 (arquivos dos produtos)"]
```

- Hoje: Docker Compose local e CI (typecheck, build, testes) no GitHub Actions.
- Futuro: deploy em EC2 com banco gerenciado no RDS, arquivos dos produtos digitais no S3, segredos em Secrets Manager e CD no GitHub Actions. Nada disso existe ainda.
