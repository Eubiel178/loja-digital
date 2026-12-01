# Arquitetura - Loja Digital

Monorepo com dois pacotes, cada um com deploy independente na Vercel: `loja-digital-web` (Next.js 16) e `loja-digital-api` (NestJS). Contrato em [`api-contract.md`](api-contract.md).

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
    GW["Stripe (gateway de pagamento)"]

    U -->|"HTTP + cookie access_token"| N
    N --- RW
    RW -->|"proxy same-origin"| A
    N -->|"Server Components: fetch com API_URL + cookie"| A
    A -->|"TypeORM"| DB
    U -->|"redirect: paga no Checkout hospedado"| GW
    GW -->|"POST /api/webhooks/stripe (assinatura verificada)"| A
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
    M --> PM["PaymentsModule"]
    M --> HE["HealthModule"]
    AU --> US
    OR --> PR
    PM --> OR
```

```mermaid
flowchart LR
    C["Controller (HTTP, DTOs, Swagger)"] --> S["Service (regras de negócio)"] --> R["Repository TypeORM (entities)"] --> DB[("PostgreSQL")]
```

Controller só valida e serializa; Service concentra regras (posse do pedido, idempotência); acesso a dados via repositórios TypeORM. O guard JWT lê o cookie; o webhook usa a assinatura da Stripe (SDK oficial) sobre o corpo bruto.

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

### 3.2 Compra + Checkout Stripe + webhook assinado (idempotente)

```mermaid
sequenceDiagram
    participant B as Navegador
    participant A as API
    participant D as PostgreSQL
    participant S as Stripe
    B->>A: POST /api/orders {productId} (cookie)
    A->>D: INSERT orders status=pending
    A-->>B: 201 {id, productId, status: pending}
    B->>A: POST /api/orders/:id/checkout (cookie)
    A->>A: advisory lock por order_id (evita 2 sessões/cobrança dupla)
    A->>S: checkout.sessions.create (preço congelado)
    S-->>A: session {id, url}
    A->>D: INSERT payments status=created
    A-->>B: 200 {checkoutUrl}
    B->>S: redirect: paga no Checkout hospedado (cartão de teste)
    S->>A: POST /api/webhooks/stripe checkout.session.completed + stripe-signature
    A->>A: stripe.webhooks.constructEvent(raw body, assinatura) confere?
    alt assinatura inválida
        A-->>S: 401
    else válida
        A->>D: UPDATE orders SET status=paid (se ainda pending) + payments SET status=paid
        A-->>S: 200 {received: true} (repetições também retornam 200)
    end
    S-->>B: redirect de volta para /orders?paid=:id
    B->>A: GET /api/orders/:id/payment (rede de segurança se o webhook atrasar/falhar)
```

## 4. ADRs curtos

| # | Decisão | Motivo | Trade-off |
|---|---|---|---|
| 1 | Monorepo com dois pacotes (web e API), deploy independente de cada um | Contrato explícito entre os dois, histórico único, deploy e ciclo de vida de cada pacote continuam independentes | Contrato precisa ser mantido em sincronia (`api-contract.md`) |
| 2 | JWT em cookie httpOnly + rewrites same-origin | JS do navegador não lê o token (mitiga XSS); sem CORS/credentials no fluxo normal | Sem revogação; depende do proxy do Next |
| 3 | TypeORM + migrations | Schema versionado e reprodutível; entidades tipadas | `migrationsRun` aplica as migrations pendentes no próprio boot da API (exceto em `NODE_ENV=test`), então o primeiro start após uma mudança de schema é mais lento e a API precisa de permissão de escrita no banco |
| 4 | Webhook assinado pela Stripe (SDK oficial) sobre o corpo bruto | Autentica o gateway sem sessão; idempotente; SDK cobre verificação e parsing do evento | Segredo por endpoint (um para o dashboard de produção, outro para `stripe listen` local); a tolerância de timestamp da Stripe mitiga replay, mas não elimina — um replay dentro da janela ainda é aceito |
| 5 | NestJS modular | Módulos coesos por domínio, DI e testes simples | Mais cerimônia que um app Express mínimo |
| 6 | Checkout Stripe hospedado (sem Stripe.js/Elements no front) | Nenhum dado de cartão passa pelo nosso código; menos superfície de PCI | Menos controle sobre a UI de pagamento; depende de `success_url`/`cancel_url` para o retorno |
| 7 | Tabela `payments` separada de `orders` | Histórico de tentativas (sessão expirada, reaproveitada, paga) sem sujar o status do pedido; preço congelado em `amount_cents` no momento do checkout | Uma consulta a mais (`findByUser` busca o pagamento mais recente por pedido) |
| 8 | `ExceptionFilter` global (`AllExceptionsFilter`) | Erro inesperado do SDK da Stripe (rede, rate limit) não deve cair no 500 cru do Nest sem log nem mensagem decente pro cliente | `HttpException`s continuam no formato padrão do Nest; só o que não é mapeado explicitamente (erros da Stripe, qualquer outro) passa pelo filtro — ver `api-contract.md` |

## 5. Segurança

- Senhas com bcrypt; mínimo de 8 caracteres.
- Cookie `access_token` httpOnly, `sameSite=lax`, `secure` em produção.
- `helmet`, validação de DTO e `@nestjs/throttler`.
- Assinatura do webhook verificada pelo SDK oficial da Stripe (`stripe.webhooks.constructEvent`), nunca por comparação manual.
- Autorização por posse: pedidos e pagamentos filtrados por `user_id` do token.
- Checkout e confirmação de pagamento protegidos contra condição de corrida (advisory lock por `order_id`) e contra cobrança dupla.
- Segredos só por variáveis de ambiente (`.env`/`.env.local` fora do git).
- Limites conhecidos: sem refresh/revogação de token, sem proteção CSRF além de `sameSite=lax`, throttler em memória.

## 6. Infraestrutura e deploy

```mermaid
flowchart LR
    PUSH["git push"]
    PUSH --> GH["GitHub Actions (CI: typecheck, build, testes)"]
    PUSH --> VW["Vercel (integração Git): deploy de loja-digital-web"]
    PUSH --> VA["Vercel (integração Git): deploy de loja-digital-api"]
    VA --> NEON[("Postgres gerenciado (Neon)")]
```

- **Hoje**: Docker Compose só para desenvolvimento local (banco em container). CI no GitHub Actions roda typecheck, build e testes a cada push/PR — unitários nas duas apps, e2e só na API (o web usa Vitest, sem e2e). O deploy em si não passa pelo GitHub Actions: é a própria integração Git da Vercel que builda e publica a cada push, web em https://loja-digital-web.vercel.app e API em https://loja-digital-api.vercel.app, com Postgres gerenciado (Neon), fora do Docker.
- **Futuro, não implementado**: segredos em um gerenciador dedicado (hoje são env vars da Vercel), CD automatizado além do que a própria integração Git da Vercel já faz, armazenamento de arquivos dos produtos digitais em um object storage (hoje o catálogo é só metadados, sem arquivo para entregar).
