# Arquitetura - Loja Digital

## 1. Visao geral

Monolito Node 22 + Express, que serve tres "faces" no mesmo processo: API JSON (`/api`), paginas EJS renderizadas no servidor (`/login`, `/register`, produtos, pedidos), SPA estatica em `/app` e Swagger UI em `/docs`. Persistencia em PostgreSQL 16. Tudo sobe com `docker compose up --build` (servicos `app` e `db`). O contrato da API esta em [api-contract.md](api-contract.md); o modelo de dados em [MER.md](MER.md).

## 2. Diagrama de contexto/containers

```mermaid
flowchart LR
    user([Usuario])
    gw["Gateway de pagamento simulado<br/>(curl/script com HMAC)"]

    subgraph compose["Docker Compose"]
        subgraph appc["Container app - Node 22 / Express :3000"]
            spa["Arquivos estaticos /app<br/>(SPA vanilla)"]
            swg["Swagger UI /docs"]
            api["API JSON /api"]
            views["Views EJS<br/>(login, register, products, orders)"]
            wh["Webhook /webhooks/payment"]
        end
        db[("PostgreSQL 16<br/>container db :5432<br/>volume pgdata")]
    end

    user -->|"HTTP"| spa
    user -->|"HTTP"| views
    user -->|"HTTP"| swg
    spa -->|"fetch + cookie de sessao"| api
    gw -->|"POST + x-signature"| wh
    api -->|"SQL (pg)"| db
    views -->|"SQL (pg)"| db
    wh -->|"SQL (pg)"| db
```

## 3. Componentes / camadas de `src/`

```mermaid
flowchart TB
    server["server.js<br/>bootstrap: init DB e listen"]
    app["app.js<br/>createApp: middlewares e montagem de rotas"]
    auth["auth.js<br/>requireAuth"]
    subgraph routes["routes/"]
        rapi["api.js - /api (JSON)"]
        rauth["auth.js - login/registro (EJS)"]
        rshop["shop.js - produtos/pedidos (EJS)"]
        rwh["webhook.js - /webhooks/payment"]
    end
    views["views/*.ejs"]
    db["db.js<br/>Pool pg, query, init"]
    schema[("schema.sql")]
    pg[("PostgreSQL")]

    server --> app
    server --> db
    app --> routes
    routes --> auth
    rauth --> views
    rshop --> views
    routes --> db
    db --> schema
    db --> pg
```

Camadas: bootstrap (`server.js`), configuracao HTTP (`app.js`: JSON com `rawBody`, sessao, estaticos), rotas (controle + SQL direto, sem camada de servico/repositorio), acesso a dados (`db.js`). O `rawBody` e guardado para validar o HMAC do webhook.

## 4. Diagramas de sequencia

### (a) Cadastro / login com sessao

```mermaid
sequenceDiagram
    actor U as Navegador
    participant A as API Express
    participant S as MemoryStore
    participant D as PostgreSQL

    U->>A: POST /api/auth/register {email, password}
    A->>A: valida (senha >= 8) e bcrypt.hash
    A->>D: INSERT INTO users (email, password_hash)
    alt email ja existe
        D-->>A: violacao UNIQUE
        A-->>U: 409 erro
    else ok
        D-->>A: id
        A->>S: session.userId = id
        A-->>U: 201 {id, email} + Set-Cookie connect.sid (httpOnly)
    end
    U->>A: POST /api/auth/login {email, password}
    A->>D: SELECT por email
    A->>A: bcrypt.compare
    alt invalido
        A-->>U: 401
    else valido
        A->>S: session.userId = id
        A-->>U: 200 {id, email} + cookie
    end
    U->>A: GET /api/auth/me (cookie)
    A->>S: busca sessao
    A-->>U: 200 {id, email} ou 401
```

### (b) Compra + confirmacao por webhook HMAC

```mermaid
sequenceDiagram
    actor U as Navegador
    participant A as API Express
    participant D as PostgreSQL
    participant G as Gateway simulado

    U->>A: POST /api/orders {productId} (cookie)
    A->>D: SELECT produto
    A->>D: INSERT orders (status pending)
    A-->>U: 201 {id, productId, status pending}

    Note over G: Pagamento aprovado
    G->>G: assinatura = HMAC-SHA256(corpo bruto, WEBHOOK_SECRET)
    G->>A: POST /webhooks/payment {orderId} + x-signature
    A->>A: recalcula HMAC sobre rawBody
    A->>A: timingSafeEqual(assinatura, esperada)
    alt assinatura invalida
        A-->>G: 401
    else valida
        A->>D: UPDATE orders SET status='paid' WHERE id=orderId RETURNING id
        alt nenhuma linha (pedido inexistente)
            A-->>G: 404
        else
            A-->>G: 200 {ok: true}
        end
    end
    Note over G,A: Reenvio do mesmo evento repete o UPDATE (paid continua paid) e responde 200: idempotente
    U->>A: GET /api/orders
    A-->>U: pedido com status paid
```

### (c) simulate-payment

```mermaid
sequenceDiagram
    actor U as Navegador
    participant A as API Express
    participant D as PostgreSQL

    U->>A: POST /api/orders/:id/simulate-payment (cookie)
    alt NODE_ENV = production
        A-->>U: 403
    else sem sessao
        A-->>U: 401
    else
        A->>D: UPDATE orders SET status='paid' WHERE id=:id AND user_id=sessao
        alt 0 linhas (inexistente ou de outro usuario)
            A-->>U: 404
        else
            A-->>U: 200 {id, status paid}
        end
    end
```

## 5. ADRs (decisoes de arquitetura)

**ADR-1: Sessao em cookie em vez de JWT**
- Contexto: app web monolitica, mesmo dominio para front e API.
- Decisao: `express-session` com cookie `connect.sid` httpOnly, sameSite=lax.
- Consequencia: logout/revogacao simples e nada de token no JS; porem estado no servidor. O MemoryStore perde sessoes ao reiniciar e nao escala horizontalmente (trocar por `connect-pg-simple`/Redis). Exige protecao CSRF.

**ADR-2: SQL puro com `pg`, sem ORM**
- Contexto: 3 tabelas, queries triviais, projeto didatico.
- Decisao: `pg.Pool` e queries parametrizadas direto nas rotas.
- Consequencia: poucas dependencias, SQL transparente e protegido contra injection; sem migrations nem mapeamento automatico, e rotas acopladas ao SQL (extrair repositorios se crescer).

**ADR-3: Webhook com HMAC e UPDATE idempotente**
- Contexto: provedores reenviam eventos; endpoint e publico e nao usa sessao.
- Decisao: assinatura `x-signature` = HMAC-SHA256 hex do corpo bruto com `WEBHOOK_SECRET`, comparada com `timingSafeEqual`; efeito e `UPDATE ... SET status='paid'`.
- Consequencia: reentrega segura (200 sempre que o pedido existe) sem tabela de eventos; nao ha protecao contra replay com timestamp nem trilha de auditoria.

**ADR-4: Front vanilla sem build**
- Contexto: SPA pequena, sem necessidade de toolchain.
- Decisao: HTML/CSS/JS estaticos em `public/`, servidos em `/app` pelo proprio Express.
- Consequencia: zero build e deploy trivial; sem componentes/tipagem/bundling, manutencao manual se a UI crescer.

**ADR-5: Gateway de pagamento simulado**
- Contexto: nao ha contrato com provedor real; precisa-se demonstrar o fluxo assincrono.
- Decisao: o "gateway" e qualquer cliente que assine o webhook com o segredo compartilhado, mais `simulate-payment` (bloqueado em producao).
- Consequencia: fluxo completo testavel localmente; trocar por provedor real exige adaptar o payload e validar o formato de assinatura dele.

## 6. Seguranca

Implementado:
- Senhas com **bcrypt** (hash salgado; nunca em claro).
- **Queries parametrizadas** ($1, $2...) contra SQL injection.
- Cookie de sessao **httpOnly** (inacessivel ao JS) e sameSite=lax.
- Webhook autenticado por **HMAC** com comparacao em tempo constante (**timingSafeEqual**).
- `simulate-payment` bloqueado em producao e restrito ao dono do pedido.
- Segredos via variaveis de ambiente (`SESSION_SECRET`, `WEBHOOK_SECRET`); os defaults de dev nao devem ir a producao.

Lacunas conhecidas:
- **CSRF**: sem token; sameSite=lax mitiga apenas parcialmente.
- **Rate limit**: login/cadastro sem limite (forca bruta).
- **helmet**: sem cabecalhos de seguranca (CSP, HSTS etc.).
- **Store de sessao**: MemoryStore; usar store persistente e `cookie.secure` atras de HTTPS.
- Webhook sem protecao a replay (timestamp/nonce); sem logs de auditoria.

## 7. Escalabilidade e proximos passos (roadmap, nao implementado)

- Sessao em store compartilhado (Postgres/Redis) para multiplas instancias atras de um balanceador.
- **AWS**: app em EC2 (ou container), banco em **RDS** PostgreSQL, estaticos/arquivos digitais em **S3**, segredos em Secrets Manager.
- **CI com GitHub Actions**: `npm ci`, subir Postgres como service, `npm test`, build da imagem Docker.
- Migrations versionadas, `order_items`/`payments` (ver [MER.md](MER.md)), logs estruturados e healthcheck (`/health`) no orquestrador.
- Gateway real com validacao de timestamp e fila para processar webhooks.
