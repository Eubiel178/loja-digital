# Modelo de Dados (MER) - Loja Digital

Fonte: `schema.sql` (PostgreSQL 16). Criado no start da aplicacao, de forma idempotente (`CREATE TABLE IF NOT EXISTS`), sem migrations.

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

Cardinalidades: um usuario tem 0..N pedidos; um produto aparece em 0..N pedidos; cada pedido pertence a exatamente 1 usuario e 1 produto.

## 2. Modelo conceitual

- **Usuario**: pessoa que se cadastra com e-mail e senha. O e-mail identifica o usuario (unico).
- **Produto**: item digital do catalogo, com nome, descricao e preco. O catalogo e global (nao pertence a usuario).
- **Pedido**: intencao/registro de compra de UM produto por UM usuario. Nasce `pending` e passa a `paid` quando o pagamento e confirmado (webhook ou `simulate-payment`).

Relacionamentos: Usuario 1:N Pedido; Produto 1:N Pedido. Entre Usuario e Produto existe, portanto, uma relacao N:M resolvida pela entidade associativa Pedido (que ainda carrega atributos proprios: status e data).

## 3. Modelo logico

```
users    (id PK, email UNIQUE NOT NULL, password_hash NOT NULL, created_at)
products (id PK, name NOT NULL, description NOT NULL, price_cents NOT NULL CHECK > 0)
orders   (id PK, user_id FK -> users.id NOT NULL,
          product_id FK -> products.id NOT NULL,
          status NOT NULL CHECK IN ('pending','paid'), created_at)
```

Normalizacao: 3FN. O preco fica em `products`; o pedido nao copia o preco (ver "Evolucoes").

## 4. Dicionario de dados

### users

| Coluna | Tipo | Nulo | Descricao |
|---|---|---|---|
| id | SERIAL (INTEGER) | Nao | PK, autoincremento |
| email | TEXT | Nao | Login do usuario; UNIQUE |
| password_hash | TEXT | Nao | Hash bcrypt da senha (nunca a senha em claro) |
| created_at | TIMESTAMPTZ | Sim | Data de cadastro, default `now()` |

### products

| Coluna | Tipo | Nulo | Descricao |
|---|---|---|---|
| id | SERIAL (INTEGER) | Nao | PK |
| name | TEXT | Nao | Nome do produto |
| description | TEXT | Nao | Descricao; default `''` |
| price_cents | INTEGER | Nao | Preco em centavos (ex.: 4990 = R$ 49,90); CHECK > 0 |

### orders

| Coluna | Tipo | Nulo | Descricao |
|---|---|---|---|
| id | SERIAL (INTEGER) | Nao | PK |
| user_id | INTEGER | Nao | FK para `users.id` (dono do pedido) |
| product_id | INTEGER | Nao | FK para `products.id` (produto comprado) |
| status | TEXT | Nao | `pending` (default) ou `paid` |
| created_at | TIMESTAMPTZ | Sim | Data de criacao, default `now()` |

## 5. Regras de negocio e constraints

| Regra | Onde e garantida |
|---|---|
| Preco sempre positivo | `CHECK (price_cents > 0)` |
| Status somente `pending` ou `paid` | `CHECK (status IN ('pending','paid'))` |
| Novo pedido comeca `pending` | `DEFAULT 'pending'` |
| E-mail nao se repete | `UNIQUE` em `users.email` (API responde 409) |
| Pedido exige usuario e produto existentes | `FOREIGN KEY` + `NOT NULL` (sem `ON DELETE`: padrao NO ACTION impede apagar usuario/produto com pedidos) |
| Dinheiro em centavos inteiros | Tipo INTEGER; evita erro de ponto flutuante |
| Pagar e idempotente | `UPDATE ... SET status='paid'` pode repetir sem efeito colateral (ver ARQUITETURA.md) |
| Usuario so ve/paga os proprios pedidos | Filtro por `user_id` da sessao na camada de API |
| Senha minima de 8 caracteres | Validacao na API (contrato) |

Seed: 3 produtos inseridos apenas se `products` estiver vazia.
Nao ha transicao `paid -> pending`; o status so avanca.

## 6. Evolucoes possiveis (nao implementadas)

- **order_items**: separar itens do pedido (`order_id`, `product_id`, `quantity`, `unit_price_cents`) para carrinho com varios produtos; congela o preco no momento da compra.
- **payments**: tabela de tentativas/transacoes (`order_id`, `provider`, `external_id`, `amount_cents`, `status`, `paid_at`), permitindo reembolso e auditoria de webhooks.
- **Afiliados**: `affiliates` + `affiliate_id` em `orders` e comissao por venda.
- Outros: novos status (`canceled`, `refunded`), `updated_at`, indices em `orders(user_id)`, migrations versionadas.
