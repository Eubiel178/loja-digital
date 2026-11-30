# API contract (source of truth for API, web and docs)

Base: `http://localhost:3001/api`. JSON. Auth = JWT in httpOnly cookie `access_token` (7d, sameSite=lax, secure when NODE_ENV=production), set by login/register.
Errors: `{ "statusCode": number, "message": string | string[], "error": string }` (Nest default). Messages in pt-BR where custom.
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
| GET | /api/orders | cookie | - | 200 `[{id,productId,productName,priceCents,status,createdAt}]` newest first | 401 |
| POST | /api/orders/:id/simulate-payment | cookie (own order) | - | 200 `{id,status:"paid"}` | 401, 403 in production, 404 |
| POST | /api/webhooks/payment | HMAC | `{orderId:number}`, header `x-signature` = hex HMAC-SHA256(raw body, WEBHOOK_SECRET) | 200 `{ok:true}` idempotent | 400, 401 bad signature, 404 |
| GET | /api/health | no | - | 200 `{ok:true}` | - |

Swagger UI: `/api/docs`. Env: PORT=3001, DATABASE_URL, JWT_SECRET, WEBHOOK_SECRET, CORS_ORIGIN=http://localhost:3000.
Web app (port 3000) proxies `/api/*` to API via Next rewrites (same-origin cookies); server components call `API_URL` directly and forward the cookie.
