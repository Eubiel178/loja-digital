# Arquitetura do front-end (Next.js 16)

## 1. Visão geral

```mermaid
flowchart LR
    B["Navegador"] -->|"páginas e /api/*"| P
    subgraph WEB["Next.js :3000"]
        P["proxy.ts (guarda de rotas)"]
        R["App Router (RSC + Client Components)"]
        RW["rewrites /api/:path*"]
    end
    R -->|"fetch server-side: API_URL + cookie"| A["API NestJS :3001"]
    RW -->|"proxy same-origin"| A
```

O browser nunca chama a API em outra origem: mutações (login, criar pedido, pagar) vão para `/api/*` no próprio Next, que faz o rewrite para `API_URL`. Assim o cookie `access_token` (httpOnly) trafega same-origin.

## 2. Roteamento

Route groups organizam layouts sem afetar a URL. Estrutura em `src/app` (fonte de verdade é a pasta):

```mermaid
flowchart TD
    RL["app/layout.tsx (html, tema, header)"]
    RL --> LOJA["(shop): / e products/[id]"]
    RL --> AUTH["(auth): login e register"]
    RL --> ORD["orders (protegida)"]
    RL --> DS["design-system"]
    RL --> NF["not-found.tsx / error.tsx global"]
    LOJA --> L1["loading.tsx: skeleton do catálogo"]
    ORD --> L2["loading.tsx + error.tsx"]
```

- **layout.tsx**: persiste entre navegações; o layout raiz define `<html>`, fonte, tema e navegação.
- **loading.tsx**: fallback de Suspense automático durante o fetch do Server Component.
- **error.tsx**: error boundary (Client Component) com ação de tentar de novo.
- **not-found.tsx**: 404 global e acionado por `notFound()` quando `getProduct` retorna `null`.

### proxy.ts

No Next 16, `proxy.ts` substitui o antigo `middleware.ts` e roda antes do render, apenas nos caminhos do `matcher`:

```mermaid
flowchart TD
    Q["Requisição: /orders, /login, /register"] --> C{"cookie access_token?"}
    C -->|"não e rota /orders"| L["redirect /login?next=/orders"]
    C -->|"sim e rota /login ou /register"| H["redirect /"]
    C -->|"demais casos"| OK["segue para a rota"]
```

O proxy só checa a **presença** do cookie (otimista, sem validar o JWT). A validação real acontece na API: se o token estiver expirado, `getOrders` retorna `null` e a página trata como sessão inválida. O parâmetro `next` passa por `safeNext()` para impedir open redirect (`//evil.com`).

## 3. Server vs Client Components

Padrão: tudo é Server Component. `"use client"` só onde há estado, eventos ou APIs do browser.

| Tipo | Usado para |
|---|---|
| Server | Páginas, listagem de produtos, pedidos, layouts; chamam `lib/api/server.ts` |
| Client | Formulários de login/cadastro, botões de comprar/pagar, tema, modais (Radix Dialog) |

Regra prática: manter o Client Component o mais folha possível; páginas ficam no servidor e passam dados por props.

## 4. Data fetching e cache

```mermaid
sequenceDiagram
    participant B as Navegador
    participant S as Server Component
    participant A as API
    B->>S: GET /orders (cookie)
    S->>A: fetch API_URL/api/orders (header cookie, no-store)
    A-->>S: 200 lista ou 401
    S-->>B: HTML renderizado
    B->>A: POST /api/orders (via rewrite, client.ts)
    A-->>B: 201
    B->>S: router.refresh()
```

- **Leitura pública** (`getProducts`, `getProduct`): `fetch` com `next: { revalidate: 60 }` (cache de 60 s).
- **Leitura autenticada** (`getOrders`, `getCurrentUser`): `cache: 'no-store'` com o cookie da requisição via `cookies()`; nunca cacheada, para não vazar dados entre usuários.
- `lib/api/server.ts` devolve `null` em qualquer falha (API fora, 401, 404): a UI decide entre estado vazio, `notFound()` ou redirect, sem exceções não tratadas. Exceção: `getOrderPaymentResult` (usada só no retorno do Checkout, `/orders?paid=`) devolve `{ ok, data? }` em vez de `null`, pra distinguir "falhou ao checar" de "pagamento ainda pendente" e mostrar o banner certo.
- **Mutações**: `lib/api/client.ts` no browser, sempre em `/api/*`; erros normalizados por `lib/api/errors.ts` (mensagens pt-BR da API). Depois da mutação, `router.refresh()` rebusca os dados do servidor.

## 5. Estilização

Tokens + Tailwind 4 + cva:

```mermaid
flowchart LR
    T["Tokens CSS em globals.css (cores, raio, espaçamento)"] --> TW["Tailwind 4 (@theme mapeia tokens em utilities)"]
    TW --> CVA["cva: variantes tipadas por componente"]
    CVA --> CN["cn() = clsx + tailwind-merge"]
    CN --> UI["Componentes em components/"]
```

- Cores e escalas são **variáveis CSS semânticas** (ex.: fundo, texto, primária), nunca valores hex soltos nos componentes.
- Variantes (`variant`, `size`) via `class-variance-authority`; `cn()` resolve conflitos de classes com `tailwind-merge`, permitindo `className` externo.
- Detalhes e catálogo de componentes: [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md) e página `/design-system`.

### Dark mode

Os tokens têm um conjunto para claro e outro para escuro, trocados por `prefers-color-scheme` e/ou pela classe/atributo no `<html>`. Como os componentes só usam tokens, não existem classes `dark:` espalhadas; basta redefinir as variáveis.

## 6. Testes

- **Vitest + jsdom + Testing Library** (`npm test`); alias `@/` configurado em `vitest.config.ts`.
- Cada componente tem `<nome>.spec.tsx` ao lado (convenção do AGENTS.md); utilitários puros (`safe-next`, `errors`) têm specs em `lib/`.
- Server Components assíncronos são testados pelas funções de dados (mock de `fetch`) e não renderizados diretamente; interação de Client Components com `user-event`.
- Sem e2e de navegador neste pacote; o contrato com a API é coberto pelos e2e de `loja-digital-api`, no mesmo monorepo.

## 7. Build e deploy

`output: 'standalone'` gera `.next/standalone/server.js` com só as dependências necessárias; o `Dockerfile` copia esse diretório e `.next/static`. `API_URL` é build arg porque os rewrites são avaliados no build.
