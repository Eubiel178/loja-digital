# Plano: fechar os gaps do desafio técnico + integrar gateway de pagamento real

## Contexto

O projeto (`loja-digital-api` + `loja-digital-web`) foi avaliado contra o desafio técnico
em `README copy.md` (ver `plan/VALIDACAO-DESAFIO.md`). O maior gap, de maior peso (25% +
parte de outros 25%), é a ausência de integração real com um gateway de pagamento —
hoje tudo é simulado (`simulate-payment` + webhook HMAC caseiro). Também faltam: seção
obrigatória de uso de IA no README, identificação do gateway escolhido, link da
aplicação hospedada, e há contradições entre documentos (migrations, monorepo, deploy).

**Prazo real**: 4 dias úteis a partir de sex 27/11/2026 (e-mail de prorrogação em
30/11/2026) — vence por volta de qui 03/12/2026.

## Histórico da decisão de gateway (importante para o README final)

1. O enunciado original (§3) exige Juntos Se Faz ou Pagsmile.
2. **Pagsmile descartado**: sandbox exige onboarding comercial + KYC/AML sem prazo
   divulgado — inviável no prazo.
3. **Juntos Se Faz** foi escolhido inicialmente (cadastro público instantâneo, API REST
   simples), mas ao criar a conta descobriu-se que a ativação do token cobra R$3,90 via
   Pix — não documentado publicamente. O usuário não queria pagar.
4. O usuário perguntou por e-mail à própria empresa (dona do gateway **e** do processo
   seletivo) sobre essa cobrança. Resposta em 30/11/2026: **"Não era esperado essa
   cobrança. Escolha qualquer gateway que te deixe confortável."** — autorização
   explícita para usar qualquer gateway de pagamento, não só os dois do §3.
   **Antes de ir pro README**: copiar a frase exata e a data do e-mail original (o texto
   acima foi parafraseado pelo usuário no chat, não colado literalmente).
5. Com essa liberdade, comparamos (via fetch direto nas docs oficiais, sem favorecer
   nenhum) **Stripe**, **Mercado Pago** e **Asaas**.

## Decisão: gateway = Stripe (Mercado Pago como plano B)

| Critério | Stripe | Mercado Pago | Asaas |
|---|---|---|---|
| Chave de teste sem KYC/pagamento | Sim, imediata | Sim (credenciais `APP_USR` automáticas) | Produção exige CPF/CNPJ + análise até 2 dias úteis |
| Simular pagamento aprovado sem dinheiro real | Sim (cartão teste, Pix "simular digitalização") | Sim (cartão "APRO", Pix auto-aprova) | Mais burocrático (2 contas sandbox + simular saldo) |
| Webhook assinado testável localmente | **Sim** — HMAC confirmado (`Stripe-Signature`) + CLI oficial `stripe listen`/`trigger` | HMAC existe (`x-signature`) mas algoritmo exato não confirmado na doc; sem CLI | **Não** — token estático, sem HMAC |
| SDK oficial Node/TS | Sim (`stripe`, maduro) | Sim (`mercadopago`) | **Não existe** oficial |
| BRL/Pix | Sim | Sim (nativo) | Sim |

**Stripe venceu no critério decisivo (webhook)**: é o único com assinatura confirmada E
uma CLI oficial que testa o webhook localmente sem precisar expor uma URL pública — isso
elimina o maior risco de cronograma que tivemos com os outros gateways (comportamento
não confirmável sem login/sandbox real).

**Ação bloqueante do usuário, antes da Fase 1** (checagem de ~15 min, para não repetir o
que aconteceu com o Juntos Se Faz):
1. Criar conta na Stripe só com e-mail.
2. Confirmar que `pk_test_`/`sk_test_` aparecem sem pedir CNPJ/KYC.
3. Criar uma Checkout Session de teste em BRL e pagar com o cartão `4242 4242 4242 4242`.

Se travar em algo, repetir a checagem no Mercado Pago (criar app, credenciais de teste,
pagar com cartão "APRO") e usá-lo no lugar — a Fase 1 abaixo é escrita para Stripe, mas
a forma geral (Checkout hospedado + webhook assinado + tabela `payments`) se adapta
facilmente ao Mercado Pago caso seja necessário trocar.

## Fase 1 — Integração do gateway (maior peso: 25% + parte de Funcionalidade)

### 1.1 Banco de dados
- Nova migration `src/database/migrations/<timestamp>-CreatePayments.ts` (seguir o padrão
  de `1700000000000-InitialSchema.ts`), criando tabela `payments`:
  `id PK, order_id FK -> orders.id, provider TEXT, external_id TEXT (stripe session id),
  amount_cents INTEGER, status TEXT DEFAULT 'created', raw_response JSONB, created_at,
  paid_at`.
- Nova entity `src/payments/payment.entity.ts` espelhando a tabela.
- `orders`/`order.entity.ts` **não mudam** — status do pedido continua só
  `pending`/`paid`; o detalhe fica em `payments`.

### 1.2 Env vars (`src/config/env.ts` + `.env.example`)
- Adicionar à interface `Env`: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `WEB_URL`
  (base URL do front, para montar `success_url`/`cancel_url`).
- Incluir `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET` na lista de obrigatórias em
  produção (mesmo bloco onde `JWT_SECRET`/`WEBHOOK_SECRET`/`DATABASE_URL` já estão,
  `env.ts:26-29`).
- Espelhar em `.env.example`.
- **Lembrete**: configurar as duas chaves nas env vars do projeto na Vercel antes do
  próximo deploy, senão `validateEnv` derruba o boot. O endpoint do dashboard da Stripe
  e o `stripe listen` local usam segredos `whsec_` **diferentes** — configurar o da
  produção separadamente.

### 1.3 Client/SDK
- Adicionar dependência `stripe` (SDK oficial) ao `package.json` da API.
- Novo arquivo `src/payments/stripe.client.ts`: instancia `new Stripe(secretKey)`,
  exporta como provider Nest (`@Injectable()`), para poder mockar em testes.

### 1.4 Módulo e endpoints novos
- Novo `PaymentsModule` (`src/payments/`), importando `OrdersModule`.
- `POST /orders/:id/checkout`: lê `product.priceCents` do pedido, congela em
  `amount_cents`, cria uma Stripe Checkout Session (`unit_amount: priceCents`, moeda
  `brl`, `metadata.orderId`, `success_url`/`cancel_url` apontando para `WEB_URL/orders`),
  grava `payments` com `status: 'created'` e `external_id: session.id`, devolve
  `{ checkoutUrl: session.url }`. Idempotente: se já existe `payment` não finalizado
  para aquele `order_id`, reaproveita a sessão em vez de criar outra.
- `POST /webhooks/stripe`: novo guard que chama
  `stripe.webhooks.constructEvent(req.rawBody, signature, STRIPE_WEBHOOK_SECRET)`
  (rawBody já habilitado globalmente em `main.ts:8`). No evento
  `checkout.session.completed`, chama `orders.markPaid(orderId, userId)` (reaproveita o
  método existente em `orders.service.ts:48-53`, sem alterá-lo) e atualiza `payments`.
  **Isso substitui** o endpoint/guard de webhook caseiro atual
  (`webhooks.controller.ts`, `webhook-signature.guard.ts`) — remover os dois, já que
  agora existe um gateway real com assinatura de verdade.
- `GET /orders/:id/payment`: consulta a sessão na Stripe (`checkout.sessions.retrieve`)
  — torna a "consulta de pagamentos" exigida pelo desafio real, não só leitura do banco
  local.
- Ajustar `orders.service.ts` (`findByUser`) para incluir o `payment` associado
  (status/`checkoutUrl`) no retorno de `GET /orders`.

### 1.5 Front-end (`loja-digital-web`)
Seguir `AGENTS.md` (function declarations, pasta kebab-case com `index.tsx` +
`.spec.tsx`, barrels):
- `src/features/orders/pay-button/index.tsx`: remover a chamada a `simulate-payment`;
  chamar `POST /orders/:id/checkout` e redirecionar (`window.location.href`) para
  `checkoutUrl` retornado (Checkout hospedado pela Stripe — sem formulário de cartão no
  nosso front, o que também ajuda no critério de segurança).
- `src/types/order.ts`: estender tipo `Order` com `payment?: { status, checkoutUrl }`.
- `order-status-badge/index.tsx`: sem mudança estrutural.
- Página `/orders` (`(account)/orders/page.tsx`) continua sendo o `success_url`/
  `cancel_url` — conferir que o `router.refresh()`/revalidação mostra o status `paid`
  após o retorno do Checkout.

### 1.6 Testes
- `src/payments/payments.service.spec.ts` (novo): mocka o client Stripe, cobre criação
  idempotente de sessão, congelamento de preço.
- `src/webhooks/stripe-webhook.guard.spec.ts` (novo, substitui o antigo
  `webhook-signature.guard.spec.ts`): usa
  `stripe.webhooks.generateTestHeaderString` (não precisa de rede) para gerar uma
  assinatura válida de teste e confirmar que o guard aceita/rejeita corretamente.
- **Nunca bater na API real da Stripe em CI** (`.github/workflows/api-ci.yml`) — tudo
  mockado.
- Testes de front: novo `.spec.tsx` para o `pay-button` atualizado.

### Verificação da Fase 1
- `npm run typecheck` e `npm test` em `loja-digital-api` e `loja-digital-web`.
- `npm run test:e2e` na API (banco de teste).
- Smoke test local: `stripe listen --forward-to localhost:3001/api/webhooks/stripe` +
  `stripe trigger checkout.session.completed` (ou um checkout real com cartão de teste)
  → conferir que `GET /orders` mostra `status: paid`.
- **Smoke test no deploy**: registrar um endpoint de webhook no dashboard da Stripe
  apontando para a URL pública da API na Vercel, e confirmar que a assinatura valida lá
  também (testar isso cedo, não no último dia — o raw body em produção é o ponto de
  risco não verificado ainsa).

## Fase 2 — README raiz + seção de uso de IA (Documentação, 10%)

- Reescrever `README.md` (raiz) seguindo §10 do desafio: nome/descrição, objetivo,
  stack, instruções de execução (local + Docker), variáveis de ambiente, **gateway
  escolhido (Stripe) + explicação da integração**, funcionalidades, link da aplicação
  hospedada.
- **Seção "Gateway escolhido"**: explicar que o desafio original listava Juntos Se Faz/
  Pagsmile, que a ativação do primeiro cobrava uma taxa não documentada, e **citar a
  frase literal + data do e-mail da empresa autorizando "qualquer gateway"** antes de
  justificar a escolha da Stripe pelos critérios técnicos (webhook testável, SDK
  oficial, etc.).
- Adicionar seção "Uso de IA" ao README raiz com os 5 pontos exigidos pelo §8
  (ferramentas, etapas, o que foi gerado, finalidade, como foi revisado/validado/
  testado) — **o conteúdo desta seção é o usuário quem escreve**, eu só preparo a
  estrutura/template com os 5 subtópicos vazios.
- Atualizar `loja-digital-api/README.md` e `docs/ARQUITETURA.md`: trocar "gateway
  simulado" pela descrição real da integração Stripe (Checkout + webhook assinado).

## Fase 3 — Corrigir contradições entre documentos

- `loja-digital-api/src/app.module.ts:24` (`migrationsRun: NODE_ENV !== 'test'`) vs ADR 3
  do `docs/ARQUITETURA.md` ("migrations rodam fora da imagem de runtime") — atualizar o
  ADR para refletir o código real.
- `docs/ARQUITETURA.md:3` e `loja-digital-api/README.md:3` dizem "dois repositórios
  independentes" — corrigir para refletir que hoje é um monorepo único.
- `loja-digital-api/README.md` e `docs/ARQUITETURA.md` §6 dizem "deploy é só roadmap,
  nada implementado" — usuário confirmou que **o deploy na Vercel já está no ar**:
  atualizar os dois documentos removendo a contradição e incluir a URL real (usuário
  informa; se não informar antes da execução, deixar marcador `<URL_AQUI>` visível para
  preencher).

## Fase 4 — Organização dos arquivos de planejamento pessoal

**Concluída.** Pasta `plan/` criada na raiz com `ESTUDO.md`, `VALIDACAO-DESAFIO.md` e
este arquivo; `.gitignore` atualizado para ignorar `plan/` inteira e `README copy.md`.

## Observação sobre execução

As Fases 2 e 3 são trabalho mecânico (editar textos, checar comandos) e podem ir direto
para o `executor-simples` com esta lista exata. A Fase 1 (integração do gateway) envolve
decisões de design já tomadas aqui, mas tem um ponto que só se confirma na prática: o
comportamento do raw body no deploy da Vercel para a verificação de assinatura — fazer
esse smoke test cedo, não no último dia.
