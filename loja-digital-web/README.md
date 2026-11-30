# loja-digital-web

Front-end da Loja Digital: vitrine de produtos digitais, cadastro/login, pedidos e pagamento real via Stripe. Consome a API NestJS do pacote `loja-digital-api`, no mesmo monorepo (contrato em `docs/api-contract.md`).

## Stack

Next.js 16 (App Router, React 19), TypeScript, Tailwind CSS 4, class-variance-authority + tailwind-merge + clsx, Radix UI (Dialog, Slot), lucide-react, Vitest + Testing Library.

## Como rodar

Requisito: Node 22 e a API rodando em `http://localhost:3001` (veja o README da API; `docker compose up --build` lá resolve).

```bash
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
npm ci
npm run dev                  # http://localhost:3000
```

`API_URL` (padrão `http://localhost:3001`) aponta para a API. Ela é usada em dois lugares: nos `rewrites` do `next.config.ts` (`/api/*` vira proxy same-origin, então o cookie httpOnly funciona) e nos Server Components, que chamam a API direto repassando o cookie. Os rewrites são resolvidos no `next build`: ao trocar `API_URL`, rebuild.

### Docker

```bash
docker build --build-arg API_URL=http://host.docker.internal:3001 -t loja-digital-web .
docker run -p 3000:3000 loja-digital-web
```

A imagem usa `output: 'standalone'`, roda como usuário não-root e expõe a porta 3000.

## Scripts

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build de produção e execução |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (`vitest run`) |

## Estrutura de pastas

```
src/
  app/          rotas (App Router): layouts, pages, loading/error/not-found
  components/   componentes de UI reutilizáveis (uma pasta kebab-case por componente)
  lib/          utilitários e clientes (lib/api: client.ts p/ browser, server.ts p/ RSC)
  styles/       globals.css (tokens de design e Tailwind)
  types/        tipos de domínio (User, Product, Order)
  proxy.ts      proteção de rotas (cookie access_token)
docs/           contrato da API, arquitetura web, design system
```

## Rotas

| Rota | Acesso | Descrição |
|---|---|---|
| `/` | público | Catálogo de produtos |
| `/products/[id]` | público | Detalhe e compra |
| `/login`, `/register` | só deslogado | Autenticação (logado é redirecionado para `/`) |
| `/orders` | autenticado | Meus pedidos e pagamento via Stripe (sem cookie, redireciona para `/login?next=...`) |
| `/design-system` | público | Vitrine dos componentes e tokens |

A lista reflete `src/app`; consulte a pasta como fonte de verdade.

## Convenções (AGENTS.md)

Resumo das regras obrigatórias de [`AGENTS.md`](AGENTS.md):

- Componentes: pasta kebab-case com `index.tsx` e `<nome>.spec.tsx`; function declarations, nunca arrow functions.
- Barrels `index.ts` com `export * from './modulo'`, alfabéticos, um por pasta que agrupa módulos.
- Imports entre pastas sempre via alias `@/`, nunca `../`; um único import por barrel.
- Tipos entre pastas com `import type { X } from "@/..."`.
- Arquivos de rota do Next mantêm os nomes exigidos e `export default` (ainda com function declaration).

## Documentação

- [`docs/ARQUITETURA-WEB.md`](docs/ARQUITETURA-WEB.md): roteamento, Server vs Client Components, data fetching, estilização e testes.
- [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) e a página `/design-system`: tokens e componentes.
- [`docs/api-contract.md`](docs/api-contract.md): contrato da API.
