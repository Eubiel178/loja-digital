# AGENTS.md — front-end conventions (mandatory)

## Components
- Folder names: lowercase kebab-case (`button/`, `form-field/`). Each component folder has `index.tsx` (the implementation itself, function name in PascalCase) and `<component-name>.spec.tsx` (tests). No separate barrel inside a component folder.
- Declare components with **function declarations**, never arrow functions: `export function Button(...) {}`.

## Barrels
- Every folder under `src/` that groups sibling modules has an `index.ts` with `export * from './<module>'`, one line per module, alphabetical. A folder with a single implementation file uses `index.ts(x)` directly, no extra barrel.
- `src/` root, config and test folders need no barrel. Verify a module is really exported by a barrel before importing through it. Do not create barrels/exports only to satisfy an import.

## Imports
- Alias `@/` → `src/` (configured in tsconfig and vitest). Any import across folders uses the alias, never `../`. Siblings in the same folder use `./file`. Barrels use relative paths for their own re-exports. Never import a folder's alias from inside that same folder (circular deps).
- Import from the right barrel (closest common ancestor). Consolidate: if several symbols come from the same barrel, use ONE import (`import { Button, Icon, Modal } from "@/components"`).
- Cross-folder type imports must be `import type { X } from "@/..."` (never inline `import { type X }`; `verbatimModuleSyntax` is on).

## Next.js exceptions
- Next route files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`) must use the file names Next requires and a default export; still use function declarations.
