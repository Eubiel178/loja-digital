# API contract (source of truth for api.js, front, swagger, docs)

JSON over HTTP, session cookie (`connect.sid`, httpOnly). Errors: `{ "error": "message in pt-BR" }`.
Money is always integer cents (`priceCents`). Dates ISO-8601.

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | /api/auth/register | no | `{email,password}` (password >= 8) | 201 `{id,email}` + logs in | 400 invalid, 409 email taken |
| POST | /api/auth/login | no | `{email,password}` | 200 `{id,email}` | 401 invalid credentials |
| POST | /api/auth/logout | no | - | 204 | - |
| GET | /api/auth/me | yes | - | 200 `{id,email}` | 401 |
| GET | /api/products | no | - | 200 `[{id,name,description,priceCents}]` | - |
| POST | /api/orders | yes | `{productId}` | 201 `{id,productId,status:"pending"}` | 400 bad id, 401, 404 product |
| GET | /api/orders | yes | - | 200 `[{id,productId,productName,priceCents,status,createdAt}]` newest first | 401 |
| POST | /api/orders/:id/simulate-payment | yes (own order) | - | 200 `{id,status:"paid"}` | 401, 404, 403 when NODE_ENV=production |
| POST | /webhooks/payment | HMAC | `{orderId}`, header `x-signature` = hex HMAC-SHA256(rawBody, WEBHOOK_SECRET) | 200 `{ok:true}` | 401 bad signature, 404 order |
| GET | /health | no | - | 200 `{ok:true}` | - |

Order status: `pending` | `paid`. Static front served at `/app/`, Swagger UI at `/docs/`, spec at `/docs/openapi.yaml`.
