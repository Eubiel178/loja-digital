# API contract (source of truth for API, web and docs)

Base: `http://localhost:3001/api`. JSON. Auth = JWT in httpOnly cookie `access_token` (7d, sameSite=lax, secure when NODE_ENV=production), set by login/register.
Errors: `{ "statusCode": number, "message": string | string[], "error": string }` (Nest default) for thrown `HttpException`s (404/409/401/validation). Messages in pt-BR where custom. Unmapped/unexpected errors go through a global `AllExceptionsFilter`: a Stripe SDK error returns its own 4xx `statusCode` or `502` (Stripe/network failure) with `{ "statusCode", "message": "Erro ao processar pagamento. Tente novamente." }` (no `error` field); any other unhandled error returns `500` with `{ "statusCode": 500, "message": "Erro interno inesperado" }`. Both can happen on `/orders/:id/checkout` and `/orders/:id/payment` if Stripe itself is unavailable.
Money: integer cents (`priceCents`). Dates ISO-8601. Order status: `pending` | `paid`.

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | /api/auth/register | no | `{email,password}` (email valid, password >= 8) | 201 `{id,email}` + cookie | 400, 409 email taken |
| POST | /api/auth/login | no | `{email,password}` | 200 `{id,email}` + cookie | 401 |
| POST | /api/auth/logout | no | - | 204, clears cookie | - |
| GET | /api/auth/me | cookie | - | 200 `{id,email}` | 401 |
| GET | /api/products | no | - | 200 `[{id,name,description,priceCents}]` | - |
| GET | /api/products/:id | no | - | 200 product | 404 |
| POST | /api/orders | cookie | `{productId:number}` | 201 `{id,productId,status:"pending"}` | 400, 401, 404 |
| GET | /api/orders | cookie | - | 200 `[{id,productId,productName,priceCents,status,createdAt,payment?:{status,checkoutUrl}}]` newest first | 401 |
| POST | /api/orders/:id/checkout | cookie (own order) | - | 200 `{checkoutUrl}` (idempotent: reuses an open Stripe Checkout Session) | 401, 404, 409 already paid |
| GET | /api/orders/:id/payment | cookie (own order) | - | 200 `{status:"created"\|"paid"\|"expired",checkoutUrl}` (re-checks Stripe if not yet paid) | 401, 404 |
| POST | /api/webhooks/stripe | Stripe signature | raw Stripe event body, header `stripe-signature` | 200 `{received:true}` idempotent (only acts on `checkout.session.completed`, acks other event types) | 401 bad signature |
| GET | /api/health | no | - | 200 `{ok:true}` | - |

Swagger UI: `/api/docs`. Env: PORT=3001, DATABASE_URL, JWT_SECRET, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, WEB_URL=http://localhost:3000, CORS_ORIGIN=http://localhost:3000.
Web app (port 3000) proxies `/api/*` to API via Next rewrites (same-origin cookies); server components call `API_URL` directly and forward the cookie.
