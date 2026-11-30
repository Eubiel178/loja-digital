# AGENTS.md — front-end conventions (mandatory)

## Components
- Folder names: lowercase kebab-case (`button/`, `form-field/`). Each component folder has `index.tsx` (the implementation itself, function name in PascalCase) and `<component-name>.spec.tsx` (tests). No separate barrel inside a component folder.
- Declare components with **function declarations**, never arrow functions: `export function Button(...) {}`.

## Componentes compostos (exceção)
Quando um componente tem várias partes estruturais que são **sempre montadas juntas pelo
consumidor em JSX** (ex.: Card com Header/Title/Description/Content/Footer; Dialog com
Trigger/Content/Header/Title/Description/Footer), ele é dividido em um arquivo por parte
dentro da própria pasta, em vez de um único `index.tsx`:
- Um arquivo por parte, nomeado `<componente>-<parte>.tsx` (kebab-case), ex.:
  `card-root.tsx`, `card-header.tsx`, `dialog-content.tsx`.
- Cada parte é uma `function` declaration nomeada em PascalCase prefixada pelo componente
  (`CardRoot`, `DialogContent`), igual à regra geral de declaração de componentes.
- `index.tsx` não contém implementação: importa cada parte e exporta **só** um objeto
  único reunindo todas, mais os `export type` de props que façam sentido:
  `export const Card = { Root: CardRoot, Header: CardHeader, ... };`
  Não exportar as partes soltas — só o objeto. Consumo é sempre `<Card.Root>`, `<Card.Header>`.
- Ordem dos `import` no `index.tsx`: alfabética por módulo (regra normal de barrel). Ordem
  das chaves no objeto: ordem de uso típico (Root primeiro, depois a ordem visual em que as
  partes costumam aparecer), não alfabética — prioriza legibilidade de quem lê o objeto.
- Diretivas de módulo (`"use client"` etc.) ficam **só** no `index.tsx` da pasta — é o único
  arquivo importável de fora dela (regra de barrel já existente: nunca importar um arquivo
  interno de outra pasta). As partes internas não repetem a diretiva.
- Continua existindo **um** `<nome>.spec.tsx` por pasta (não um por parte), testando a API
  pública montada (`Component.Root`, `Component.Parte`).
- Só vale esse tratamento quando existem partes estruturais recíprocas. Um componente com
  estado interno + hook (ex.: Toast/`ToastProvider`+`useToast`) não é um compound component:
  continua em `index.tsx` único.

## Barrels
- Every folder under `src/` that groups sibling modules has an `index.ts` with `export * from './<module>'`, one line per module, alphabetical. A folder with a single implementation file uses `index.ts(x)` directly, no extra barrel.
- `src/` root, config and test folders need no barrel. Verify a module is really exported by a barrel before importing through it. Do not create barrels/exports only to satisfy an import.

## Imports
- Alias `@/` → `src/` (configured in tsconfig and vitest). Any import across folders uses the alias, never `../`. Siblings in the same folder use `./file`. Barrels use relative paths for their own re-exports. Never import a folder's alias from inside that same folder (circular deps).
- Import from the right barrel (closest common ancestor). Consolidate: if several symbols come from the same barrel, use ONE import (`import { Button, Icon, Modal } from "@/components"`).
- Cross-folder type imports must be `import type { X } from "@/..."` (never inline `import { type X }`; `verbatimModuleSyntax` is on).

## Next.js exceptions
- Next route files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`) must use the file names Next requires and a default export; still use function declarations.
