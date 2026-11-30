# Plano: compound components (Card e Dialog)

## Contexto

O usuário pediu para investigar os componentes "compostos" do design system (vários
sub-componentes exportados soltos de um único arquivo, como `src/components/card/index.tsx`) e
formalizar o **composition pattern**: quebrar cada parte em um arquivo próprio e expor no
`index.tsx` um único objeto de namespace, consumido como `<Card.Root>`, `<Card.Title>`,
`<Dialog.Content>` etc., em vez dos nomes soltos atuais (`CardHeader`, `DialogContent`...).

Pesquisa feita (3 agentes de exploração em paralelo + 1 agente de plano independente + revisão de
um conselheiro) confirmou:
- **Card** e **Dialog** são os únicos candidatos reais no projeto — ambos já tinham várias partes
  estruturais, sempre montadas juntas pelo chamador em JSX, num único arquivo.
- **Toast** ficou de fora: é um par Provider+Context+hook (`ToastProvider`/`useToast`), sem partes
  estruturais para nomear — aplicar o padrão aqui criaria uma API decorativa sem ganho real.
- Os demais componentes (`button`, `empty-state`, `nav-link`, `product-cover`, componentes de
  `features/`) são unitários, nada a quebrar.
- O `AGENTS.md` do projeto proibia múltiplos arquivos por pasta de componente ("No separate barrel
  inside a component folder"). Isso exigiu uma exceção documentada para componentes compostos.
- Nenhum export solto (`CardHeader`, `DialogContent` etc.) sobreviveu junto do objeto — um único
  jeito de consumir, sem ambiguidade de API. Todos os consumidores foram migrados.
- Não é um compound component com Context compartilhado (tipo Radix Tabs) — é namespacing puro:
  Card não tem estado entre partes, e Dialog já recebe o dele do próprio Radix.

## Decisão

### 1. `AGENTS.md` — nova seção "Componentes compostos (exceção)"
Inserida depois de "## Components", antes de "## Barrels": quando um componente tem partes
estruturais sempre montadas juntas (Card, Dialog), ele vira um arquivo por parte
(`<componente>-<parte>.tsx`, kebab-case, cada um com uma `function` declaration prefixada pelo
componente), e o `index.tsx` só monta o objeto de namespace (`export const Card = { Root:
CardRoot, ... }`), sem exportar partes soltas. Diretivas de módulo (`"use client"`) ficam só no
`index.tsx` da pasta — único arquivo importável de fora dela. Continua existindo um
`<nome>.spec.tsx` por pasta (não um por parte). `docs/DESIGN-SYSTEM.md` ("Como estender") passou a
apontar para essa seção.

### 2. `src/components/card/` — split em arquivos
`card-root.tsx` (cva + `CardProps` + `CardRoot`, era `Card`), `card-header.tsx`, `card-title.tsx`,
`card-description.tsx`, `card-content.tsx`, `card-footer.tsx` — implementação idêntica à anterior,
só movida para arquivos próprios. `index.tsx` monta:
```tsx
export const Card = {
  Root: CardRoot,
  Header: CardHeader,
  Title: CardTitle,
  Description: CardDescription,
  Content: CardContent,
  Footer: CardFooter,
};
```
`Card.Root` manteve a assinatura (`ComponentProps<"div"> & VariantProps<typeof cardVariants>`),
então continua aceitando `children` arbitrários, `className` e props DOM sem quebrar nada.

### 3. `src/components/dialog/` — split em arquivos
`dialog-root.tsx`, `dialog-trigger.tsx`, `dialog-close.tsx` (reexports diretos do Radix),
`dialog-content.tsx` (cva com variant `side`), `dialog-header.tsx`, `dialog-title.tsx`,
`dialog-description.tsx`, `dialog-footer.tsx`. `index.tsx` é o único arquivo da pasta com
`"use client"` — tudo que ele importa entra no mesmo bundle de cliente, e nenhum arquivo interno é
importado de fora da pasta (regra de barrel já existente). Por isso `Card` não precisou de
`"use client"` e segue importável por Server Components (`login/page.tsx`, `register/page.tsx`).

### 4. Consumidores migrados (uso virou `<Card.Root>`, `<Dialog.Content>` etc.)
`card.spec.tsx`, `dialog.spec.tsx`, `src/features/catalog/product-card/` (+ spec),
`src/features/orders/order-list/` (+ spec), `src/app/(auth)/login/page.tsx`,
`src/app/(auth)/register/page.tsx`, `src/app/(docs)/design-system/page.tsx` (import + 3 seções) e
`src/features/layout/site-header/index.tsx` (menu mobile). `src/components/index.ts` não precisou
mudar (`export * from "./card"`/`"./dialog"` continuam valendo, só que o nome exportado agora é um
objeto em vez de várias funções).

## Verificação (feita)
1. `npm run typecheck` — sem erros.
2. `npm test` (vitest run) — 35 arquivos de teste, 58 testes, todos passando.
3. `npm run build` (Next.js/Turbopack) — build de produção ok, inclusive `/login` e `/register`
   (Server Components que usam `Card`, e indiretamente a fronteira client do `Dialog` via
   `site-header`).
4. Grep final por `CardHeader|CardTitle|CardDescription|CardContent|CardFooter|DialogTrigger|
   DialogContent|DialogHeader|DialogTitle|DialogDescription|DialogFooter|DialogClose` em `src/`
   confirmou que só sobraram os próprios arquivos internos de `card/` e `dialog/` (nomes de
   função), nenhum consumidor esquecido.

Falta apenas: checagem manual no browser (hover do card interativo, abrir dialog central e drawer
lateral, Esc/foco/clique fora, dark mode) e o commit, que não foi feito — não solicitado.
