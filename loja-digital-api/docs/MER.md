# Modelo de Dados (MER) - Loja Digital API

Fonte: entidades TypeORM + migrations versionadas (PostgreSQL 16), aplicadas com `npm run migration:run`.

## 1. Diagrama entidade-relacionamento

```mermaid
erDiagram
    users ||--o{ orders : "faz"
    products ||--o{ orders : "e comprado em"
    orders ||--o{ payments : "tem tentativas de"

    users {
        SERIAL id PK
        TEXT email UK "NOT NULL"
        TEXT password_hash "NOT NULL"
        TIMESTAMPTZ created_at "DEFAULT now()"
    }
    products {
        SERIAL id PK
        TEXT name "NOT NULL"
        TEXT description "NOT NULL DEFAULT ''"
        INTEGER price_cents "NOT NULL, CHECK > 0"
    }
    orders {
        SERIAL id PK
        INTEGER user_id FK "NOT NULL -> users.id"
        INTEGER product_id FK "NOT NULL -> products.id"
        TEXT status "NOT NULL, pending ou paid"
        TIMESTAMPTZ created_at "DEFAULT now()"
    }
    payments {
        SERIAL id PK
        INTEGER order_id FK "NOT NULL -> orders.id"
        TEXT provider "NOT NULL, ex. stripe"
        TEXT external_id "NOT NULL UK, id da sessao no provider"
        INTEGER amount_cents "NOT NULL, CHECK > 0"
        TEXT status "NOT NULL DEFAULT created"
        TEXT checkout_url
        JSONB raw_response
        TIMESTAMPTZ created_at "DEFAULT now()"
        TIMESTAMPTZ paid_at
    }
```

Cardinalidades: um usuário tem 0..N pedidos; um produto aparece em 0..N pedidos; cada pedido pertence a exatamente 1 usuário e 1 produto; um pedido tem 0..N pagamentos (uma sessão expirada e abandonada gera uma nova tentativa).

## 2. Modelo conceitual

- **Usuário**: pessoa que se cadastra com e-mail e senha; o e-mail é único.
- **Produto**: item digital do catálogo (global, não pertence a usuário).
- **Pedido**: registro de compra de UM produto por UM usuário. Nasce `pending` e vira `paid` quando o pagamento é confirmado — pelo webhook assinado da Stripe, ou por `GET /orders/:id/payment` como rede de segurança caso o webhook atrase ou falhe.
- **Pagamento**: uma tentativa de cobrança de um pedido num provedor externo (hoje, uma Stripe Checkout Session). Guarda o preço congelado no momento do checkout (`amount_cents`), independente de o produto mudar de preço depois.

Usuário e Produto têm relação N:M resolvida pela entidade associativa Pedido (que carrega atributos próprios: status e data).

## 3. Modelo lógico

```
users    (id PK, email UNIQUE NOT NULL, password_hash NOT NULL, created_at)
products (id PK, name NOT NULL, description NOT NULL, price_cents NOT NULL CHECK > 0)
orders   (id PK, user_id FK -> users.id NOT NULL,
          product_id FK -> products.id NOT NULL,
          status NOT NULL CHECK IN ('pending','paid'), created_at)
payments (id PK, order_id FK -> orders.id NOT NULL,
          provider NOT NULL, external_id NOT NULL UNIQUE,
          amount_cents NOT NULL CHECK > 0, status NOT NULL DEFAULT 'created',
          checkout_url, raw_response JSONB, created_at, paid_at)
```

Normalização: 3FN. O preço corrente fica em `products`; `orders` não copia preço. `payments.amount_cents` **congela** o preço no momento do checkout — é histórico de cobrança, não o preço atual do produto, por isso vive numa tabela separada em vez de uma coluna em `orders`.

## 4. Dicionário de dados

### users

| Coluna | Tipo | Nulo | Descrição |
|---|---|---|---|
| id | SERIAL (INTEGER) | Não | PK, autoincremento |
| email | TEXT | Não | Login do usuário; UNIQUE |
| password_hash | TEXT | Não | Hash bcrypt (nunca a senha em claro) |
| created_at | TIMESTAMPTZ | Sim | Data de cadastro, default `now()` |

### products

| Coluna | Tipo | Nulo | Descrição |
|---|---|---|---|
| id | SERIAL (INTEGER) | Não | PK |
| name | TEXT | Não | Nome do produto |
| description | TEXT | Não | Descrição; default `''` |
| price_cents | INTEGER | Não | Preço em centavos (4990 = R$ 49,90); CHECK > 0 |

### orders

| Coluna | Tipo | Nulo | Descrição |
|---|---|---|---|
| id | SERIAL (INTEGER) | Não | PK |
| user_id | INTEGER | Não | FK para `users.id` (dono) |
| product_id | INTEGER | Não | FK para `products.id` |
| status | TEXT | Não | `pending` (default) ou `paid` |
| created_at | TIMESTAMPTZ | Sim | Data de criação, default `now()` |

### payments

| Coluna | Tipo | Nulo | Descrição |
|---|---|---|---|
| id | SERIAL (INTEGER) | Não | PK |
| order_id | INTEGER | Não | FK para `orders.id` |
| provider | TEXT | Não | Gateway usado nessa tentativa (`stripe`) |
| external_id | TEXT | Não | Id da sessão no provider (ex. Stripe Checkout Session id); UNIQUE |
| amount_cents | INTEGER | Não | Preço congelado no momento do checkout; CHECK > 0 |
| status | TEXT | Não | `created` (default), `paid` ou `expired` |
| checkout_url | TEXT | Sim | URL do Checkout hospedado, pra reaproveitar uma sessão ainda aberta |
| raw_response | JSONB | Sim | Último payload bruto recebido do provider (sessão ou evento de webhook), para auditoria |
| created_at | TIMESTAMPTZ | Sim | Data de criação, default `now()` |
| paid_at | TIMESTAMPTZ | Sim | Preenchido quando o pagamento é confirmado |

## 5. Regras de negócio e constraints

| Regra | Onde é garantida |
|---|---|
| Preço sempre positivo | `CHECK (price_cents > 0)` |
| Status somente `pending` ou `paid` | `CHECK (status IN ('pending','paid'))` e enum na API |
| Novo pedido começa `pending` | `DEFAULT 'pending'` |
| E-mail não se repete | `UNIQUE` em `users.email` (API responde 409) |
| Pedido exige usuário e produto existentes | `FOREIGN KEY` + `NOT NULL` (sem `ON DELETE`: NO ACTION impede apagar com pedidos) |
| Dinheiro em centavos inteiros | `INTEGER`; evita erro de ponto flutuante |
| Pagar é idempotente | Marcar `paid` repetidamente não tem efeito colateral (webhook pode ser reenviado); `external_id` é `UNIQUE`, então a mesma sessão Stripe nunca gera duas linhas em `payments` |
| Checkout não gera cobrança duplicada | Advisory lock por `order_id` durante a criação da sessão (condição de corrida: duplo clique, retry de rede) |
| Preço congelado na compra | `payments.amount_cents` é copiado de `products.price_cents` no momento do checkout, não recalculado depois |
| Usuário só vê/paga os próprios pedidos e pagamentos | Filtro por `user_id` do JWT na camada de serviço |
| Senha mínima de 8 caracteres | Validação (class-validator) |
| Status só avança | Não há transição `paid -> pending` |

## 6. Evoluções possíveis (não implementadas)

- **order_items**: itens do pedido (`order_id`, `product_id`, `quantity`, `unit_price_cents`) para carrinho com vários produtos.
- **Afiliados**: `affiliates` + `affiliate_id` em `orders` e comissão por venda.
- **Reembolso**: hoje `payments.status` só vai até `paid`; faltaria um status `refunded` e o evento `charge.refunded` da Stripe.
- Novos status de pedido (`canceled`), `updated_at`, índice em `orders(user_id)`.
