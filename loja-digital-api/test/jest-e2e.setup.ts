// Must run before any test file is imported: AppModule's @Module decorator calls
// ConfigModule.forRoot() at import time, so setting these in the spec file itself
// is too late — it runs after the import, once ConfigService already captured env.
process.env.NODE_ENV = 'test';
process.env.WEBHOOK_SECRET = 'e2e-webhook-secret';
