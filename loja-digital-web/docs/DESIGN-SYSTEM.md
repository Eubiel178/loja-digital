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
| Movimento | `--duration-fast/normal/slow`, `--ease-standard/emphasized` |

Classe utilitaria de campo: `.field-control` (Input/Textarea/Select).

## Componentes (`import { ... } from "@/components"`)
| Componente | Props / variantes |
|---|---|
| `Button` | `variant` primary\|secondary\|ghost\|danger\|link; `size` sm\|md\|lg; `loading`; `fullWidth`; `asChild`; + props de `<button>` |
| `Input`, `Textarea`, `Select` | `invalid` => `aria-invalid`; `ref` como prop |
| `FormField` | `id`, `label`, `error?`, `hint?`, `children` (injeta `id`, `aria-describedby`, `aria-invalid` no filho; erro com `role="alert"`) |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | `className` |
| `Badge` | `tone` neutral\|brand\|success\|warning\|danger\|info |
| `Alert` | `tone` info\|success\|warning\|danger; `title?`; role `alert` (danger/warning) ou `status` |
| `Heading` | `level` 1-4; `as?` |
| `Text` | `variant` body\|muted\|small; `as?` |
| `Container` | `size` md\|lg\|xl |
| `Stack` | `gap` 1,2,3,4,6,8; `direction` column\|row |
| `Separator`, `Skeleton`, `Spinner` (`size` sm\|md\|lg), `EmptyState` (`title`, `description?`, `action?`) | |
| `Dialog` (+ `Trigger`, `Content`, `Header`, `Title`, `Description`, `Footer`, `Close`) | sobre `@radix-ui/react-dialog` |
| `ToastProvider`, `useToast()` | `toast({ title, description?, tone? })`; regiao `aria-live="polite"`, some em 5s |
| `ThemeToggle` | alterna `data-theme`, persiste em `localStorage` (`theme`) |
| `PriceTag` | `cents` => `R$` via `Intl.NumberFormat("pt-BR")` |

## Como estender
1. Crie `src/components/<nome-kebab>/index.tsx` e `<nome-kebab>.spec.tsx` (function declaration, `cva` + `cn`).
2. Adicione `export * from "./<nome-kebab>"` ao `src/components/index.ts` (ordem alfabetica).
3. Use somente tokens; precisa de uma cor nova? Adicione a variavel em `:root`, no bloco dark (duas vezes: `[data-theme="dark"]` e `prefers-color-scheme`) e em `@theme`.
4. Mostre-o em `src/app/(docs)/design-system/page.tsx` e documente aqui.

## Acessibilidade
- Foco: `:focus-visible` global (outline 2px `ring`).
- Botao `loading`: `aria-busy` + `disabled`. Campos invalidos: `aria-invalid` + mensagem ligada por `aria-describedby`.
- Dialog (Radix): foco preso, Esc fecha, `aria-labelledby/describedby` automaticos; botao "Fechar" rotulado.
- Texto sobre laranja usa `primary-fg` (escuro) para manter contraste AA.
- Movimento reduzido: animacoes/transicoes quase nulas sob `prefers-reduced-motion: reduce`.

## Dark mode
Variaveis sob `:root` (claro), `:root[data-theme="dark"]` e `@media (prefers-color-scheme: dark)` para `:root:not([data-theme="light"])`. `ThemeToggle` define `data-theme` no `<html>`; para evitar flash, o layout pode aplicar o tema salvo num script inline antes da hidratacao.

## Convencoes
Ver `AGENTS.md`: pastas kebab-case, `index.tsx` + `<nome>.spec.tsx`, barrels com `export *` alfabetico, alias `@/`, `import type`, function declarations.
