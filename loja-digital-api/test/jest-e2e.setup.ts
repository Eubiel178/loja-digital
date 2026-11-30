// Must run before any test file is imported: AppModule's @Module decorator calls
// ConfigModule.forRoot() at import time, so setting these in the spec file itself
// is too late — it runs after the import, once ConfigService already captured env.
process.env.NODE_ENV = 'test';
process.env.STRIPE_SECRET_KEY = 'sk_test_e2e_fake';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_e2e_fake';
// Only a default: CI's `env:` block and an explicit `DATABASE_URL=... npm run test:e2e`
// locally both win over this, since it only fills in what isn't already set.
process.env.DATABASE_URL ??= 'postgres://loja:loja@localhost:5432/loja';
