# Design System - Loja Digital

Biblioteca de UI da loja (inspiracao visual: lojas de games digitais, cabecalho escuro, destaque laranja/ambar; sem copia de marcas). Pagina viva: `/design-system`.

## Principios
- **Semantico primeiro**: componentes usam tokens (`bg-surface`, `text-text-muted`), nunca cores cruas. Trocar de tema = trocar variaveis.
- **Acessivel por padrao**: contraste AA, foco visivel global, roles/labels corretos, `prefers-reduced-motion` respeitado.
- **Pequeno e composavel**: cada componente tem uma responsabilidade; variantes via `cva`, mescla de classes via `cn` (`clsx` + `tailwind-merge`).
- **Server por padrao**: `'use client'` apenas em Dialog, Toast e ThemeToggle.

## Tokens (`src/styles/globals.css`)
| Grupo | Tokens |
|---|---|
| Marca | `brand-50..900` (laranja), fixos nos dois temas |
| Neutros | `neutral-50..950` |
| Semanticos (mudam com o tema) | `surface`, `surface-muted`, `surface-inverse`, `text`, `text-muted`, `text-inverse`, `border`, `ring`, `primary`, `primary-hover`, `primary-fg`, `link` |
| Status | `success`, `warning`, `danger`, `info` (+ `-soft` para fundos) |
| Tipografia | `text-xs..4xl`; fonte via `var(--font-sans)` (definida pelo layout com `next/font`) |
| Forma | `rounded-sm/md/lg/xl`, `shadow-sm/md/lg` |
| Camadas | `--z-dropdown/sticky/overlay/modal/toast` (use `z-(--z-modal)`) |
| Movimento | `--duration-fast/normal/slow`, `--ease-standard/emphasized`, utilitarios `animate-fade-in/out`, `animate-scale-in/out`, `animate-slide-in/out-right`, `animate-slide-in/out-top`, `animate-enter`, `animate-reward` |

Classe utilitaria de campo: `.field-control` (Input/Textarea/Select).

## Componentes (`import { ... } from "@/components"`)
| Componente | Props / variantes |
|---|---|
| `Button` | `variant` primary\|secondary\|ghost\|danger\|link; `size` sm\|md\|lg; `loading`; `fullWidth`; `asChild`; + props de `<button>` |
| `Input`, `Textarea`, `Select` | `invalid` => `aria-invalid`; `ref` como prop |
| `FormField` | `id`, `label`, `error?`, `hint?`, `children` (injeta `id`, `aria-describedby`, `aria-invalid` no filho; erro com `role="alert"`) |
| `Card` (`Card.Root`, `Card.Header`, `Card.Title`, `Card.Description`, `Card.Content`, `Card.Footer`) | `className`; `Card.Root` aceita `interactive` (eleva no hover; so dispara em `hover: hover` via Tailwind `hover:`) — usar em cartoes que representam algo navegavel (ex.: `ProductCard`, que leva a pagina de detalhe), nao em cartoes puramente estaticos (formularios, linhas de pedido) |
| `Badge` | `tone` neutral\|brand\|success\|warning\|danger\|info |
| `Alert` | `tone` info\|success\|warning\|danger; `title?`; role `alert` (danger/warning) ou `status` |
| `Heading` | `level` 1-4; `as?` |
| `Text` | `variant` body\|muted\|small; `as?` |
| `Container` | `size` md\|lg\|xl |
| `LayoutGroup` | `gap` 1,2,3,4,6,8; `direction` column\|row |
| `Separator`, `Skeleton`, `Spinner` (`size` sm\|md\|lg), `EmptyState` (`title`, `description?`, `action?`, `className?`) | entrada com `animate-enter` |
| `NavLink` | link de texto (sobre `next/link`) com sublinhado animado no hover/focus (`::after`); server-renderavel, sem hooks; usar para navegacao (ex.: header), nao para CTAs (continue usando `Button asChild`) |
| `Dialog` (`Dialog.Root`, `Dialog.Trigger`, `Dialog.Content`, `Dialog.Header`, `Dialog.Title`, `Dialog.Description`, `Dialog.Footer`, `Dialog.Close`) | sobre `@radix-ui/react-dialog`; `Dialog.Content` aceita `side` center (padrao, modal centralizado) \| right (drawer lateral, usado no menu mobile); overlay e content animam via `data-state` do Radix, sem lib externa |
| `ToastProvider`, `useToast()` | `toast({ title, description?, tone? })`; regiao `aria-live="polite"`; `success`/`info`/`neutral` somem sozinhos em 5s, `warning`/`danger` ficam ate o usuario clicar no botao "Fechar notificação" |
| `ThemeToggle` | alterna `data-theme`, persiste em `localStorage` (`theme`) |
| `PriceTag` | `cents` => `R$` via `Intl.NumberFormat("pt-BR")` |
| `ProductCover` (`features/catalog`) | capa gerada (gradiente `brand-500→brand-700` + icone lucide deterministico por `productId % N`, sem `Math.random`); `size` sm (cartao) \| lg (hero da pagina de detalhe); sempre decorativa (`aria-hidden`) |

## Como estender
1. Crie `src/components/<nome-kebab>/index.tsx` e `<nome-kebab>.spec.tsx` (function declaration, `cva` + `cn`). Para componente com partes estruturais que são sempre montadas juntas (compound component), ver a seção "Componentes compostos (exceção)" em `AGENTS.md`.
2. Adicione `export * from "./<nome-kebab>"` ao `src/components/index.ts` (ordem alfabetica).
3. Use somente tokens; precisa de uma cor nova? Adicione a variavel em `:root`, no bloco dark (duas vezes: `[data-theme="dark"]` e `prefers-color-scheme`) e em `@theme`.
4. Mostre-o em `src/app/(docs)/design-system/page.tsx` e documente aqui.

## Acessibilidade
- Foco: `:focus-visible` global (outline 2px `ring`).
- Botao `loading`: `aria-busy` + `disabled`. Campos invalidos: `aria-invalid` + mensagem ligada por `aria-describedby`.
- Dialog (Radix): foco preso, Esc fecha, `aria-labelledby/describedby` automaticos; botao "Fechar" rotulado.
- Texto sobre laranja usa `primary-fg` (escuro) para manter contraste AA.
- `--primary`/`text-primary` e so para preenchimento (botao/badge cheio, com `primary-fg` por cima, contraste bom). Texto solto sobre fundo claro **nunca** usa `text-primary` direto (fica ~2.8:1, abaixo de AA) — use `text-link`/`brand-700`, ja padrao no projeto.
- Movimento reduzido: animacoes/transicoes quase nulas sob `prefers-reduced-motion: reduce` (bloco global zera duracao). O stagger do catalogo usa `motion-safe:animate-enter`, porque o bloco global nao zera `animation-delay` — sem isso os cards ficariam invisiveis durante o delay. `template.tsx` e `EmptyState` nao tem delay, entao usam `animate-enter` direto.

## Dark mode
Variaveis sob `:root` (claro), `:root[data-theme="dark"]` e `@media (prefers-color-scheme: dark)` para `:root:not([data-theme="light"])`. `ThemeToggle` define `data-theme` no `<html>`; para evitar flash, o layout pode aplicar o tema salvo num script inline antes da hidratacao.

## Convencoes
Ver `AGENTS.md`: pastas kebab-case, `index.tsx` + `<nome>.spec.tsx`, barrels com `export *` alfabetico, alias `@/`, `import type`, function declarations.
