# Plano: identidade visual + microinterações — loja-digital-web

## Contexto

O usuário pediu para tornar a plataforma mais bonita, moderna e acolhedora, com animações e
microinterações consistentes (modais, menus, botões, header, transições de página, feedback de
sucesso/erro), preservando desempenho, acessibilidade e a identidade do produto. O usuário optou
explicitamente por um plano **completo**, sem recortar pelo prazo do desafio técnico em curso
(ver `plan/VALIDACAO-DESAFIO.md` e `plan/PLANO-AJUSTES-GAPS-VALIDACAO.md`). Este plano não toca
nessas pendências; é só a frente de UI/UX.

**Stack confirmada**: Next.js 16 (App Router) + React 19 + Tailwind v4 (`@theme` em
`src/styles/globals.css`, sem `tailwind.config.js`) + CVA + Radix (`react-dialog`, `react-slot`) +
lucide-react. **Sem lib de animação instalada.** O projeto já tem uma base de design tokens rica
(cores semânticas por tema, tipografia, raios, sombras, z-index, e tokens de motion
`--ease-standard/emphasized` + `--duration-fast/normal/slow` que **existem mas não são usados em
nenhuma animação real hoje**) e uma convenção própria documentada em `docs/DESIGN-SYSTEM.md`:
*"Server por padrão: `'use client'` apenas em Dialog, Toast e ThemeToggle"*. Qualquer peça nova
deve respeitar isso — a maior parte do que foi pedido dá para fazer só com CSS (`@keyframes` +
atributos `data-state` que o Radix `Dialog` já expõe), sem converter componentes server em client
e sem adicionar framer-motion/GSAP. Página viva `/design-system` + `docs/DESIGN-SYSTEM.md` são o
catálogo oficial — todo componente/variante novo entra lá (passo explícito em cada item abaixo,
não uma tarefa separada no fim).

Este plano foi revisado por duas opiniões independentes (um agente conselheiro e um segundo agente
que leu o código-fonte real de forma independente); divergências entre elas foram resolvidas a
favor da leitura que verificou o código diretamente (ex.: é o `PayButton`, não o `BuyButton`, que
redireciona para a Stripe; o risco real de contraste é `text-primary` usado como cor de texto, não
o texto do botão primário).

## Fase 0 — Fundação de motion (bloqueia as fases seguintes)

**Arquivo:** `src/styles/globals.css`

- Criar `@keyframes` para: `fade-in`/`fade-out`, `scale-in`/`scale-out` (zoom ~95%→100%),
  `slide-in-right`/`slide-out-right` (drawer), `slide-in-top`/`slide-out-top` (se precisar de
  banner), e registrar como utilitários `--animate-*` dentro do bloco `@theme` (equivalente nativo
  do Tailwind v4 ao antigo plugin `tailwindcss-animate`).
- Amarrar tudo aos tokens que já existem: **`--ease-standard` para overlay/drawer/dialog/toast**
  (sóbrio, recorrente); **`--ease-emphasized` reservado só para o momento único de recompensa**
  (sucesso de pagamento) — não usar o overshoot em interações repetidas, isso vira o "exagero
  cansativo" que o usuário pediu para evitar.
- Qualquer token novo que envolva cor precisa ser duplicado nos dois blocos de tema escuro
  (`:root[data-theme="dark"]` e `@media (prefers-color-scheme: dark)`) — são blocos espelhados
  hoje e um terceiro token esquecido em um dos dois vira bug só-no-automático-ou-só-no-manual.
- Não mexer no bloco `@media (prefers-reduced-motion: reduce)` (já zera durações globalmente) —
  só garantir que cada keyframe nova tenha estado inicial/final definidos (`fill-mode` correto)
  para terminar no lugar certo mesmo com duração ~0.
- Regra de contraste a documentar em `docs/DESIGN-SYSTEM.md`: `--primary` é só para preenchimento
  (botão/badge cheio, onde o texto é `--primary-fg`, já com contraste bom); texto solto nunca usa
  `--primary`/`text-primary` diretamente (fica ~2.8:1 em fundo claro) — usa `--link`/`brand-700`,
  que já é o padrão em uso.

## Fase 1 — Componentes compartilhados

1. **`Button`** (`src/components/button/index.tsx`)
   - Feedback de clique: `active:scale-[0.97]` (CSS puro, já tem `transition-colors`).
   - **Corrigir bug de CLS**: hoje `{loading && <Spinner/>}{children}` em `flex gap-2` faz o botão
     alargar ao entrar em loading. Reservar o espaço do spinner (ex.: grid de largura fixa ou
     `invisible` no texto mantendo a largura) para não deslocar vizinhos.
2. **`Card`** (`src/components/card/index.tsx`): hover com elevação (`shadow-sm`→`shadow-md` +
   `translateY(-2px)`) sob `@media (hover: hover)`, para não grudar em toque/mobile.
3. **`Dialog`** (`src/components/dialog/index.tsx`)
   - Animar `Overlay` e `Content` via `data-[state=open]:animate-* data-[state=closed]:animate-*`
     (Radix `Presence` já atrasa o unmount até `animationend` — entrada/saída sem nenhuma lib).
   - Cuidado: o `Content` centralizado usa `translate` (não `transform`) para centralizar
     (`-translate-x-1/2 -translate-y-1/2`); a keyframe não pode tocar essa propriedade, só
     `opacity`/`scale`/`transform`.
   - Adicionar variante `side="center" | "right"` via `cva` no próprio `DialogContent` (não
     duplicar componente) para o **menu mobile virar um drawer lateral** em vez do modal
     centralizado atual — mantendo `role="dialog"`, o nome acessível "Menu" e o fechamento por
     Escape intactos, para não quebrar `site-header.spec.tsx`
     (`getByRole('dialog', { name: 'Menu' })`).
4. **`Toast`** (`src/components/toast/index.tsx`)
   - Adicionar fase de saída (`leaving`) com animação antes de remover do array; limpar o
     `setTimeout` de auto-dismiss no unmount (hoje não é limpo — vazamento pequeno).
   - Acessibilidade: toasts `danger`/`warning` ganham botão de fechar e não somem sozinhos em 5s
     (ou um tempo bem maior) — hoje um erro desaparece sem o usuário conseguir reler/fechar
     manualmente. `success`/`info` mantêm os 5s.
5. **Header** (`src/features/layout/site-header/index.tsx`)
   - Não reaproveitar `Button` para os links de navegação ("Produtos", "Meus pedidos", "Entrar").
     Criar um componente leve de link de texto (sem hooks, continua server-renderável, **não**
     adiciona um 4º `'use client'`) só para o sublinhado animado (`::after`, `scale-x-0→100
     origin-left` em `:hover`/`:focus-visible`). "Cadastrar" e "Sair" continuam como `Button` real
     (CTA) — cria hierarquia nav-vs-ação que hoje não existe (tudo é pílula igual).
   - Indicador de página ativa (`aria-current` via `usePathname()`) fica **fora de escopo agora**:
     exigiria um novo client component e quebraria os 3 testes de `site-header.spec.tsx` que
     mockam `next/navigation` sem essa função — não foi pedido (o pedido fala só em hover).
6. **`PayButton`** (`src/features/orders/pay-button/index.tsx`)
   - **Corrigir bug real**: faz `window.location.href = checkoutUrl` e nunca reseta `loading`; ao
     voltar pelo botão "Voltar" do navegador (bfcache), a página pode restaurar com o botão travado
     em loading. Adicionar listener de `pageshow`/`persisted`.
   - Aproveitar o mesmo clique para trocar o rótulo para "Redirecionando para pagamento seguro…" —
     é a única transição de checkout que faz sentido, já que o Stripe é redirect de página inteira
     (fora do domínio).

## Fase 2 — Peças novas e páginas

7. **`ProductCover`** (novo: `src/features/catalog/product-cover/index.tsx` +
   `product-cover.spec.tsx` + linha no barrel de `features/catalog`). `Product` não tem campo de
   imagem (`type Product = { id, name, description, priceCents }`), então a capa é gerada no
   front: gradiente + ícone lucide determinístico por `id % N` (sem `Math.random`, para não causar
   mismatch de hidratação SSR/CSR). Restringir o gradiente à faixa escura da paleta
   (`brand-500→brand-700`), nunca `brand-50→brand-300`, para não falhar contraste com ícone/texto
   claro fixo. Usado pequeno no `ProductCard` e ampliado na página de detalhe.
8. **Página de detalhe de produto** (`src/app/(shop)/products/[id]/page.tsx`): hoje é só
   `Heading` + `Text` + `PriceTag` + `BuyButton` em coluna única, sem nenhum destaque visual.
   Adicionar `ProductCover` como hero e, a partir de `md`, layout de duas colunas
   (capa à esquerda, informações à direita).
9. **`src/app/template.tsx`** (novo, raiz): animação de entrada de página (fade + leve
   `translateY`, ≤200ms, sem overshoot). `template.tsx` é remontado a cada navegação (ao contrário
   de `layout.tsx`), então o header/footer não re-animam a cada troca de rota, e não precisa de
   `'use client'` nem rastrear `pathname` manualmente — resolve "transições suaves entre páginas"
   de forma idiomática ao App Router que o projeto já usa. Cuidado com LCP: animar só
   `opacity`/`transform`, sem stagger na primeira seção acima da dobra.
10. **Catálogo** (`src/features/catalog/product-grid/index.tsx`): stagger de entrada dos cards via
    `nth-child` + `animation-delay` em CSS puro — sem converter `ProductGrid` (hoje Server
    Component) em client component.
11. **Feedback de sucesso em `/orders?paid=`** (`src/app/(account)/orders/page.tsx` +
    `src/features/orders/order-list/index.tsx`): é o único momento real de "recompensa" hoje na
    plataforma. Animar a entrada do banner de sucesso (`Alert`, já renderizado no servidor, sem
    CLS) com um ícone de check e usar `--ease-emphasized` aqui (o único lugar reservado para esse
    easing) + destacar brevemente a `Card` do pedido recém-pago em `OrderList` (comparando o id do
    pedido com o parâmetro `paid`). Sem confete nem lib de partículas.
12. Polir estados de `EmptyState`, `error.tsx` e `not-found.tsx` com a mesma entrada
    fade/translateY do item 9, e revisar hierarquia tipográfica (`Heading`/`Text`) e espaçamento
    nessas telas e nas de auth (`(auth)/login`, `(auth)/register`) para consistência — sem
    introduzir componentes novos ali, só aplicar os tokens já existentes com mais rigor.

## Fase 3 — Documentação (passo de cada item acima, não tarefa à parte)

Para cada peça nova/alterada (variante `side` do `Dialog`, componente de link do header,
`ProductCover`, tokens `--animate-*`, botão de fechar do `Toast`): adicionar uma linha na tabela de
`docs/DESIGN-SYSTEM.md` e um exemplo vivo em `src/app/(docs)/design-system/page.tsx` — é convenção
obrigatória do próprio repo (`AGENTS.md`).

## Explicitamente fora de escopo

- **framer-motion / GSAP / qualquer lib de animação**: tudo pedido mapeia para CSS + `Presence`
  do Radix; adicionar lib JS só se no futuro entrar gesto de arrastar (swipe-to-dismiss) ou
  transição "magic move" card→detalhe — nenhum dos dois foi pedido agora.
- **View Transitions API nativa** (`document.startViewTransition`): maturidade incerta no App
  Router hoje; `template.tsx` (item 9) já cobre a necessidade pedida.
- **Dropdown/Popover/Carrinho**: não existem hoje nem há necessidade de produto (menu do usuário
  logado são 2 botões simples, não há filtro de catálogo nem carrinho). Não criar esses primitivos
  especulativamente — só nomear as keyframes de forma genérica (feito na Fase 0) para que fiquem
  prontas quando houver necessidade real.
- **Checkout embutido (modal) em vez de redirect Stripe**: mudaria o fluxo de pagamento/backend,
  não é tarefa de identidade visual.
- **Fonte de exibição nova**: `Inter` (via `next/font`) já está no projeto; é ajuste de
  escala/peso/tracking no que existe, não uma segunda webfont.

## Verificação

- `npm run typecheck` e `npm test` (vitest) em `loja-digital-web` — atenção: o ambiente de teste
  (jsdom) não carrega `globals.css`, então nenhuma animação é validada automaticamente; a
  verificação visual é manual.
- Rodar o dev server e checar manualmente, em **claro e escuro**, nas larguras ~375px, 768px e
  1280px: menu mobile (agora drawer lateral, Escape fecha, foco preso), hover/clique de
  Button/Card, abrir/fechar Dialog, Toast de sucesso e de erro (erro não some sozinho), stagger do
  catálogo, entrada de página via `template.tsx`, banner de sucesso em `/orders?paid=<id>` com a
  linha do pedido destacada.
- Ativar "reduzir movimento" no SO e confirmar que tudo continua funcional (Dialog/drawer ainda
  abrem/fecham, só sem a animação).
- Navegar o drawer mobile e os toasts só por teclado.
- Baseline de Lighthouse (performance e CLS) antes de começar e depois de cada fase, comparando —
  por regra do projeto, só afirmar melhora com número que comprove; se piorar, reverter esse item
  e reportar.
- Reusar/editar diretamente (não recriar): `Button`, `Card`, `Dialog`, `Toast`, `Alert`,
  `EmptyState`, `cn()` (`src/lib/cn.ts`), tokens de `globals.css`, e os barrels existentes por
  pasta — conforme `AGENTS.md` (pastas kebab-case, `index.tsx` + `.spec.tsx`, imports via alias
  `@/`, nunca `../`).
