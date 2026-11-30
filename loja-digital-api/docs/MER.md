# Modelo de Dados (MER) - Loja Digital API

Fonte: entidades TypeORM + migrations versionadas (PostgreSQL 16), aplicadas com `npm run migration:run`.

## 1. Diagrama entidade-relacionamento

```mermaid
erDiagram
    users ||--o{ orders : "faz"
    products ||--o{ orders : "e comprado em"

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
```

Cardinalidades: um usuário tem 0..N pedidos; um produto aparece em 0..N pedidos; cada pedido pertence a exatamente 1 usuário e 1 produto.

## 2. Modelo conceitual

- **Usuário**: pessoa que se cadastra com e-mail e senha; o e-mail é único.
- **Produto**: item digital do catálogo (global, não pertence a usuário).
- **Pedido**: registro de compra de UM produto por UM usuário. Nasce `pending` e vira `paid` quando o pagamento é confirmado (webhook ou `simulate-payment`).

Usuário e Produto têm relação N:M resolvida pela entidade associativa Pedido (que carrega atributos próprios: status e data).

## 3. Modelo lógico

```
users    (id PK, email UNIQUE NOT NULL, password_hash NOT NULL, created_at)
products (id PK, name NOT NULL, description NOT NULL, price_cents NOT NULL CHECK > 0)
orders   (id PK, user_id FK -> users.id NOT NULL,
          product_id FK -> products.id NOT NULL,
          status NOT NULL CHECK IN ('pending','paid'), created_at)
```

Normalização: 3FN. O preço fica em `products`; o pedido não copia o preço (ver "Evoluções").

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

## 5. Regras de negócio e constraints

| Regra | Onde é garantida |
|---|---|
| Preço sempre positivo | `CHECK (price_cents > 0)` |
| Status somente `pending` ou `paid` | `CHECK (status IN ('pending','paid'))` e enum na API |
| Novo pedido começa `pending` | `DEFAULT 'pending'` |
| E-mail não se repete | `UNIQUE` em `users.email` (API responde 409) |
| Pedido exige usuário e produto existentes | `FOREIGN KEY` + `NOT NULL` (sem `ON DELETE`: NO ACTION impede apagar com pedidos) |
| Dinheiro em centavos inteiros | `INTEGER`; evita erro de ponto flutuante |
| Pagar é idempotente | Marcar `paid` repetidamente não tem efeito colateral (webhook pode ser reenviado) |
| Usuário só vê/paga os próprios pedidos | Filtro por `user_id` do JWT na camada de serviço |
| Senha mínima de 8 caracteres | Validação (class-validator) |
| Status só avança | Não há transição `paid -> pending` |

## 6. Evoluções possíveis (não implementadas)

- **order_items**: itens do pedido (`order_id`, `product_id`, `quantity`, `unit_price_cents`) para carrinho com vários produtos e preço congelado na compra.
- **payments**: tentativas/transações (`order_id`, `provider`, `external_id`, `amount_cents`, `status`, `paid_at`) para reembolso e auditoria de webhooks.
- **Afiliados**: `affiliates` + `affiliate_id` em `orders` e comissão por venda.
- Novos status (`canceled`, `refunded`), `updated_at`, índice em `orders(user_id)`.
