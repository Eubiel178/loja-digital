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

| Camada    | Stack                                                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Back-end  | NestJS 12, TypeScript, TypeORM + PostgreSQL 16, JWT (cookie httpOnly), bcryptjs, class-validator, helmet, throttler, Swagger, Jest + supertest |
| Front-end | Next.js 16 (App Router, React 19), TypeScript, Tailwind CSS 4, Radix UI, Vitest + Testing Library                                              |
| Pagamento | SDK oficial `stripe` (Node), Stripe Checkout Session hospedado, webhook assinado                                                               |
| Infra     | Docker Compose (dev local), GitHub Actions (CI), deploy na Vercel                                                                              |

## Instruções para execução local

Requisitos: Node 22+ para rodar (as imagens de produção usam `node:22-alpine`); Node 24 para os testes da API (Jest usa `require(esm)`, CI pinado em 24 — ver `.github/workflows/api-ci.yml`), Docker (ou um PostgreSQL 16 acessível), conta Stripe em modo teste.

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

Também é possível rodar esses comandos a partir da raiz do repositório, sem dar `cd` em cada pacote. Por exemplo, `npm run install:all` instala as dependências dos dois projetos, `npm run api:dev` sobe a API e `npm run web:dev` sobe o front-end.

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

| Variável                | Descrição                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Connection string do PostgreSQL                                                                               |
| `JWT_SECRET`            | Segredo de assinatura do JWT                                                                                  |
| `STRIPE_SECRET_KEY`     | Chave secreta da Stripe (`sk_test_...`) — Developers > API keys                                               |
| `STRIPE_WEBHOOK_SECRET` | Signing secret do endpoint de webhook (`whsec_...`) — Developers > Webhooks, ou impresso pelo `stripe listen` |
| `WEB_URL`               | Base do front, usada para montar `success_url`/`cancel_url` do Checkout                                       |
| `CORS_ORIGIN`           | Origem permitida (o front, em dev `http://localhost:3000`)                                                    |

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

> **"Não era esperado essa cobrança. Escolha qualquer gateway que te deixe confortável."**

Com essa liberdade, a escolha foi a **Stripe**: sandbox sem KYC/pagamento, chave de teste
liberada na hora, SDK Node oficial, suporte a BRL e, acima de tudo, documentação clara e
confirmada de como validar a assinatura do webhook (a notificação de "pagamento confirmado"),
além de uma ferramenta de linha de comando oficial (`stripe listen`/`trigger`) que permite
testar esse webhook na própria máquina **antes** de publicar o projeto na internet.

Isso importava porque, com o Juntos Se Faz, o problema (a taxa de R$ 3,90) só apareceu
depois de já ter criado a conta de verdade — não dava pra saber antes. Com a Stripe, dava
pra confirmar que a parte mais arriscada da integração funcionava sem precisar se comprometer
com o gateway primeiro, o que evitou correr o mesmo risco de novo com o prazo curto do desafio.

### Como a integração funciona

- `POST /orders/:id/checkout` cria (ou reaproveita, se ainda aberta) uma Stripe Checkout
  Session hospedada pela própria Stripe — o usuário é redirecionado para pagar lá, sem
  formulário de cartão no nosso front. A "transação" no nosso front é iniciada pelos botões
  Comprar/Pagar (que criam o pedido e a sessão de checkout); o formulário de pagamento em si
  é intencionalmente o da Stripe, não um formulário próprio — evita lidar com dados de cartão
  no nosso código.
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

- **Quais ferramentas de IA foram utilizadas:** ChatGPT, OpenCode e Claude Code.
- **Em quais etapas do desenvolvimento foram utilizadas:** do início ao fim do projeto. ChatGPT na etapa de pesquisa (por exemplo, para comparar gateways de pagamento e chegar à melhor opção, a Stripe); OpenCode para tirar dúvidas pontuais sobre trechos de código; Claude Code do planejamento à execução e validação, seguindo um ciclo orientado por uma spec (um plano técnico revisado antes de cada etapa da implementação).
- **Quais funcionalidades ou trechos de código foram desenvolvidos com auxílio de IA:** o projeto inteiro — API, front-end, integração com a Stripe (Checkout Session, webhook assinado, proteção contra condição de corrida e cobrança dupla), documentação (README, contrato da API, modelo de dados, arquitetura) e os testes automatizados.
- **Qual foi a finalidade da utilização dessas ferramentas:** acelerar a pesquisa de qual gateway usar, esclarecer dúvidas técnicas ao longo do desenvolvimento, e executar a implementação de forma planejada e verificável — plano revisado antes de codificar, implementação seguindo o plano, validação ao final de cada etapa.
- **Como o código gerado foi revisado, validado e testado:** o plano de implementação foi revisado antes de começar o código; a implementação rodou com typecheck, testes unitários e testes e2e (contra um banco de dados real) nas duas aplicações, além de build e de um smoke test manual com um pagamento de teste real na Stripe; um segundo agente de IA, independente e sem acesso às conclusões do primeiro, revisou o código em busca de bugs antes de finalizar.
