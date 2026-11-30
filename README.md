# Loja Digital

Loja simples de produtos digitais: cadastro/login, catálogo, pedidos e um webhook de pagamento simulado.
Stack: Node 22, Express, EJS, PostgreSQL.

## Rodar

```
docker compose up --build
```
Abra http://localhost:3000.

## Testar

```
docker compose up -d db
npm ci
npm test
```

## Rotas

- Autenticação e loja: veja `src/routes/auth.js` e `src/routes/shop.js` (cadastro, login, produtos, pedidos).
- `POST /webhooks/payment` — corpo `{"orderId": 1}`, header `x-signature` = HMAC-SHA256 (hex) do corpo bruto com `WEBHOOK_SECRET` (padrão `dev-webhook-secret`). Marca o pedido como `paid`. Repetir é seguro (200). Assinatura inválida: 401. Pedido inexistente: 404.

### Exemplo (bash)

```
BODY='{"orderId":1}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac dev-webhook-secret | awk '{print $NF}')
curl -X POST localhost:3000/webhooks/payment -H "content-type: application/json" -H "x-signature: $SIG" -d "$BODY"
```

### Exemplo (PowerShell)

```powershell
$body = '{"orderId":1}'
$h = [System.Security.Cryptography.HMACSHA256]::new([Text.Encoding]::UTF8.GetBytes('dev-webhook-secret'))
$sig = ($h.ComputeHash([Text.Encoding]::UTF8.GetBytes($body)) | ForEach-Object { $_.ToString('x2') }) -join ''
Invoke-RestMethod -Method Post -Uri http://localhost:3000/webhooks/payment -ContentType 'application/json' -Headers @{ 'x-signature' = $sig } -Body $body
```

## Decisões simples e limites

- Sessão em `MemoryStore`: perde o login ao reiniciar e não escala; em produção use `connect-pg-simple`.
- Gateway de pagamento simulado: o webhook só valida a assinatura e marca o pedido como pago.
- Sem proteção CSRF.
- Schema criado no start (`schema.sql`, idempotente), sem migrations.
