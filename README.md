# Loja Digital

Loja de produtos digitais (e-books, cursos em vídeo, templates) com cadastro/login,
catálogo, pedidos e **pagamento real via Stripe** (Checkout hospedado + webhook assinado).
Projeto para o desafio técnico de Desenvolvedor Full Stack Júnior.

**Aplicação hospedada:** https://loja-digital-web.vercel.app
(API: https://loja-digital-api.vercel.app/api/docs — Swagger)

## Objetivo

Demonstrar uma aplicação Full Stack simples e funcional, com integração real a um
gateway de pagamento, persistência em banco relacional, autenticação e testes
automatizados — sem a complexidade de um sistema de produção.

## Monorepo

Um único repositório com dois pacotes independentes (deploys separados na Vercel):

- [`loja-digital-api/`](loja-digital-api/) — API NestJS.
- [`loja-digital-web/`](loja-digital-web/) — front-end Next.js.

## Tecnologias utilizadas

| Camada | Stack |
|---|---|
| Back-end | NestJS 12, TypeScript, TypeORM + PostgreSQL 16, JWT (cookie httpOnly), bcryptjs, class-validator, helmet, throttler, Swagger, Jest + supertest |
| Front-end | Next.js 16 (App Router, React 19), TypeScript, Tailwind CSS 4, Radix UI, Vitest + Testing Library |
| Pagamento | SDK oficial `stripe` (Node), Stripe Checkout Session hospedado, webhook assinado |
| Infra | Docker Compose (dev local), GitHub Actions (CI), deploy na Vercel |

## Instruções para execução local

Requisitos: Node 22, Docker (ou um PostgreSQL 16 acessível), conta Stripe em modo teste.

```bash
# 1. Banco de dados
cd loja-digital-api
docker compose up -d db

# 2. API — start:dev já aplica as migrations pendentes (migrationsRun)
cp .env.example .env.local      # preencha STRIPE_SECRET_KEY e STRIPE_WEBHOOK_SECRET (veja abaixo)
npm ci
npm run start:dev               # http://localhost:3001/api

# 3. Front-end (em outro terminal)
cd ../loja-digital-web
cp .env.example .env.local
npm ci
npm run dev                     # http://localhost:3000
```

Para o webhook da Stripe funcionar localmente, use o [Stripe CLI](https://stripe.com/docs/stripe-cli):

```bash
stripe login
stripe listen --events checkout.session.completed --forward-to localhost:3001/api/webhooks/stripe
```

O comando acima imprime um `whsec_...` — cole em `STRIPE_WEBHOOK_SECRET` no `.env.local` da API
e reinicie-a. Detalhes completos (Docker, scripts, testes) em cada README:
[`loja-digital-api/README.md`](loja-digital-api/README.md) e
[`loja-digital-web/README.md`](loja-digital-web/README.md).

## Configuração das variáveis de ambiente

Cada pacote tem seu próprio `.env.example`. Resumo das obrigatórias:

**API** (`loja-digital-api/.env.example`):

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | Connection string do PostgreSQL |
| `JWT_SECRET` | Segredo de assinatura do JWT |
| `STRIPE_SECRET_KEY` | Chave secreta da Stripe (`sk_test_...`) — Developers > API keys |
| `STRIPE_WEBHOOK_SECRET` | Signing secret do endpoint de webhook (`whsec_...`) — Developers > Webhooks, ou impresso pelo `stripe listen` |
| `WEB_URL` | Base do front, usada para montar `success_url`/`cancel_url` do Checkout |
| `CORS_ORIGIN` | Origem permitida (o front, em dev `http://localhost:3000`) |

**Web** (`loja-digital-web/.env.example`): `API_URL`, apontando para a API.

Nenhuma credencial real fica no repositório — só os `.env.example` com placeholders.

## Gateway escolhido: Stripe

O enunciado original (§3) exigia **Juntos Se Faz** ou **Pagsmile**. O Pagsmile foi
descartado por exigir onboarding comercial e KYC/AML sem prazo divulgado, inviável no
prazo do desafio. O Juntos Se Faz foi escolhido inicialmente, mas ao criar a conta
descobriu-se que a ativação do token de API cobrava uma taxa de R$ 3,90 via Pix, não
documentada publicamente.

Diante disso, a própria empresa (dona do gateway e do processo seletivo) foi consultada
por e-mail sobre essa cobrança. A resposta, em 30/11/2026, autorizou explicitamente o uso
de qualquer gateway de pagamento:

> **[PREENCHER]** — cole aqui, entre aspas, a frase exata da resposta da empresa (o texto
> deste README não deve parafrasear; o enunciado original exige a integração com um dos
> dois gateways listados no §3, então essa autorização por escrito é o que legitima a
> troca de gateway).

Com essa liberdade, **Stripe**, **Mercado Pago** e **Asaas** foram comparados (sandbox sem
KYC, simulação de pagamento aprovado sem dinheiro real, webhook assinado testável,
SDK Node oficial, suporte a BRL/Pix). A Stripe venceu pelo critério decisivo — é a única
com assinatura de webhook confirmada na documentação **e** uma CLI oficial
(`stripe listen`/`trigger`) que testa o webhook localmente sem expor URL pública,
eliminando o maior risco de cronograma (o mesmo tipo de risco que já havia custado tempo
com o Juntos Se Faz).

### Como a integração funciona

- `POST /orders/:id/checkout` cria (ou reaproveita, se ainda aberta) uma Stripe Checkout
  Session hospedada pela própria Stripe — o usuário é redirecionado para pagar lá, sem
  formulário de cartão no nosso front.
- `POST /webhooks/stripe` recebe o evento `checkout.session.completed`, com a assinatura
  verificada via SDK oficial (`stripe.webhooks.constructEvent`), e marca o pedido como
  pago. Idempotente e protegido contra condição de corrida (duplo clique/retry não gera
  duas sessões nem cobra duas vezes).
- `GET /orders/:id/payment` consulta o status do pagamento direto na Stripe — cobre o caso
  do webhook atrasar ou falhar em chegar.
- Uma tabela `payments` guarda cada tentativa (sessão, valor congelado, status, resposta
  bruta) para auditoria, sem acoplar isso à tabela `orders`.

## Principais funcionalidades

- Cadastro, login e logout (JWT em cookie httpOnly).
- Catálogo de produtos digitais.
- Criação de pedidos e listagem dos pedidos do usuário, com status do pagamento.
- Checkout real via Stripe e confirmação por webhook assinado.
- Documentação interativa da API (Swagger, `/api/docs`).
- Testes automatizados (unitários nas duas aplicações; e2e na API), rodando em CI.

## Utilização de inteligência artificial

<!-- Preencha os 5 pontos abaixo, exigidos pelo §8 do desafio. -->

- **Quais ferramentas de IA foram utilizadas:** _preencher_.
- **Em quais etapas do desenvolvimento foram utilizadas:** _preencher_.
- **Quais funcionalidades ou trechos de código foram desenvolvidos com auxílio de IA:** _preencher_.
- **Qual foi a finalidade da utilização dessas ferramentas:** _preencher_.
- **Como o código gerado foi revisado, validado e testado:** _preencher_.
