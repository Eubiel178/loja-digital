# Plano: fechar os gaps apontados na validação do desafio

## Contexto

A validação completa do projeto `loja-digital` contra o desafio técnico (ver `README copy.md`)
encontrou o projeto em bom estado geral, mas com 3 pontos que valem ajuste antes da entrega, na
ordem em que o usuário confirmou:

1. **Backend sem `ExceptionFilter` global**: um erro inesperado do SDK da Stripe (rede fora do ar,
   rate limit, chave inválida) hoje cai no 500 genérico do NestJS, sem nenhum tratamento
   deliberado — achado tanto por mim quanto pelo agente de auditoria independente.
2. **Front engole falhas em silêncio no retorno do Checkout**: `orders/page.tsx:15` chama
   `getOrderPayment(paid)` e descarta o resultado — não existe nenhum feedback visual (nem de
   sucesso, nem de falha) quando o usuário volta do Stripe Checkout para `/orders?paid=<id>`.
3. **Contradição pública entre dois arquivos sobre a citação do e-mail da empresa**: o usuário
   confirmou que a frase no README ("Não era esperado essa cobrança. Escolha qualquer gateway que
   te deixe confortável.") **é exata**, mas `plan/PLANO-INTEGRACAO-GATEWAY.md:27-28` (escrito antes
   de o README ser preenchido) ainda diz o contrário — que foi parafraseada. Os dois arquivos estão
   públicos no `main` e seriam lidos pela própria empresa citada.

O item "formulário para iniciar uma transação" foi decidido pelo usuário como **não precisa de
código** — só reforçar a explicação já existente no README de que o fluxo é
Comprar/Pagar → Stripe Checkout hospedado por design (evita formulário de cartão no próprio
front). Isso está essencialmente coberto pelo ajuste do item 3 (que já comunica melhor o estado do
pagamento) e por uma frase a mais no README — não entra como tarefa de código separada.

## Abordagem

### 1. `ExceptionFilter` global para erros não tratados (API)

Não existe hoje nenhum `@Catch`/`ExceptionFilter` no repo, nem pasta `src/common/`, nem uso de
`Logger`. Os testes de guard/service existentes (`stripe-webhook.guard.spec.ts`,
`payments.service.spec.ts`) evitam `TestingModule` e instanciam a classe direto com mocks
`jest.fn()` — o filtro novo segue o mesmo estilo.

- **Novo arquivo**: `loja-digital-api/src/all-exceptions.filter.ts` (solto na raiz de `src/`, ao
  lado de `app.setup.ts`/`main.ts` — sem criar uma pasta `common/` só pra um arquivo, já que não há
  precedente disso no repo).
  - `@Catch() export class AllExceptionsFilter implements ExceptionFilter`.
  - Se `exception instanceof HttpException` (cobre `NotFoundException`, `ConflictException`,
    `UnauthorizedException`, erros do `ValidationPipe`, etc.): repassa `exception.getStatus()` e
    `exception.getResponse()` sem alterar nada — comportamento atual preservado, não deve quebrar
    nenhum teste e2e/unit existente.
  - Se `exception instanceof Stripe.errors.StripeError` (import `Stripe` de `'stripe'`, igual
    `payments.service.ts:4`): usa `exception.statusCode` quando for um 4xx (erro do lado da
    requisição/cartão), senão cai em `502 Bad Gateway` (erro do lado da Stripe/rede). Mensagem
    genérica pro cliente ("Erro ao processar pagamento. Tente novamente."), sem vazar detalhes
    internos do Stripe.
  - Qualquer outro erro: `500` com mensagem genérica ("Erro interno inesperado").
  - Loga a exceção completa (stack, e pra Stripe também `.type`/`.code`) via `Logger` do
    `@nestjs/common` (contexto `'AllExceptionsFilter'`) — primeira vez que o repo usa `Logger`, mas
    é a ferramenta padrão do próprio framework.
- **Registro**: `app.useGlobalFilters(new AllExceptionsFilter())` em
  `loja-digital-api/src/app.setup.ts`, logo após o `useGlobalPipes` existente.
- **Teste novo**: `loja-digital-api/src/all-exceptions.filter.spec.ts`, seguindo o estilo de
  `stripe-webhook.guard.spec.ts` — instancia o filtro direto, monta um `ArgumentsHost` falso com
  `jest.fn()` no lugar de `response.status()/.json()`, e cobre os 3 ramos (HttpException repassada,
  StripeError mapeado, erro genérico → 500).

### 2. Front: distinguir falha de "nada a mostrar" e dar feedback visual no retorno do Checkout

`get<T>()` em `loja-digital-web/src/lib/api/server.ts:6-16` é usado por `getOrders`,
`getCurrentUser`, `getProducts`, `getProduct` e `getOrderPayment`, sempre retornando `null` em
qualquer falha — mudar a assinatura dele quebraria todos esses pontos. Em vez disso, só
`getOrderPayment` passa a expor um resultado diferenciado; os outros usos ficam exatamente como
estão.

- **`loja-digital-web/src/lib/api/server.ts`**: extrair um `fetchResult<T>()` interno que retorna
  `{ ok: true; data: T } | { ok: false }` (a request falhou — rede ou HTTP não-2xx), usado como base
  tanto pelo `get<T>()` existente (que continua devolvendo `T | null`, sem mudar a API pública usada
  por `getOrders`/`getCurrentUser`/`getProducts`/`getProduct`) quanto por uma nova função exportada
  `getOrderPaymentResult(id)` que devolve o resultado diferenciado pro caso específico do retorno do
  Checkout. `getOrderPayment` continua existindo sem mudança de contrato.
- **`loja-digital-web/src/app/(account)/orders/page.tsx`**: quando `paid` vier na query string,
  chama `getOrderPaymentResult(paid)` e renderiza um `<Alert>` (componente já existe, é
  server-renderable, não precisa de `'use client'`) logo acima do `<OrderList>`:
  - resultado falhou → `tone="danger"`, título "Não foi possível confirmar o pagamento agora".
  - resultado ok e `status === 'paid'` → `tone="success"`, título "Pagamento confirmado".
  - resultado ok e `status !== 'paid'` (ainda não processado) → `tone="warning"`, título "Pagamento
    pendente", pedindo pra atualizar a página em instantes.
  - Mantém intacto o `Alert tone="danger"` já existente para falha de `getOrders()`.
  - Sem duplicação com o badge por linha (`OrderStatusBadge`, que lê `order.status`, não
    `order.payment.status`) — são coisas diferentes.
- **Testes**: não existe nenhum teste de `page.tsx` no repo hoje — seria o primeiro desse tipo, e
  Server Components com `searchParams`/`next/headers` não são triviais de testar com o setup atual
  de Vitest + Testing Library. Verificação deste item fica por `npm run typecheck` + `npm run build`
  e teste manual local. Dá pra isolar a lógica de escolha do `tone`/mensagem em uma função pura
  testável, se quiser cobertura automatizada depois.

### 3. Corrigir a contradição em `plan/PLANO-INTEGRACAO-GATEWAY.md:27-28`

Usuário confirmou que a frase no README é exata. A nota em `plan/PLANO-INTEGRACAO-GATEWAY.md:27-28`
("o texto acima foi parafraseado pelo usuário no chat, não colado literalmente") foi escrita antes
de o README ser preenchido de verdade (commit `468c158`) e ficou desatualizada — hoje ela contradiz
publicamente o próprio README, na frente da empresa que mandou o e-mail. Ajuste: edição mínima e
textual, só nessas duas linhas, deixando claro que a frase final no README é a literal confirmada
pelo usuário (sem reescrever o resto do plano, que é um registro histórico do processo e pode manter
outras menções desatualizadas, como `simulate-payment`, esperadas num documento de planejamento
anterior à implementação).

## Arquivos a alterar

| Arquivo | Mudança |
|---|---|
| `loja-digital-api/src/all-exceptions.filter.ts` | **novo** — filtro global |
| `loja-digital-api/src/all-exceptions.filter.spec.ts` | **novo** — testes do filtro |
| `loja-digital-api/src/app.setup.ts` | registra `app.useGlobalFilters(new AllExceptionsFilter())` |
| `loja-digital-web/src/lib/api/server.ts` | extrai `fetchResult<T>`, adiciona `getOrderPaymentResult` |
| `loja-digital-web/src/app/(account)/orders/page.tsx` | renderiza banner de sucesso/erro/pendente no retorno do Checkout |
| `README.md` (raiz) | frase curta reforçando que Comprar/Pagar → Checkout hospedado é a resposta intencional ao requisito de formulário |
| `plan/PLANO-INTEGRACAO-GATEWAY.md` | corrige linhas 27-28 (nota desatualizada sobre a citação) |

## Verificação

1. **Backend**: `npm run typecheck`, `npm test` e `npm run test:e2e` em `loja-digital-api` — os
   existentes devem continuar passando (comportamento de `HttpException` preservado) e os novos
   testes do filtro devem passar. Smoke test manual: forçar um erro da Stripe (ex.: chave inválida
   temporária localmente) e confirmar que a resposta vem no formato novo, não no 500 cru do Nest.
2. **Frontend**: `npm run typecheck`, `npm test`, `npm run build` em `loja-digital-web`. Teste
   manual local: rodar a API + o front, fazer um pedido, pagar com cartão de teste da Stripe, voltar
   pra `/orders?paid=<id>` e confirmar visualmente o banner de sucesso; testar também
   `/orders?paid=999999` (pedido inexistente) pra ver o banner de erro/pendente aparecer sem quebrar
   a página.
3. **Docs**: `git diff` em `plan/PLANO-INTEGRACAO-GATEWAY.md` deve mostrar só a correção pontual das
   linhas 27-28, nada mais.
4. Rodar a suíte completa (typecheck + testes + build, API e Web) antes de commitar, do mesmo jeito
   que foi feito na validação original.
