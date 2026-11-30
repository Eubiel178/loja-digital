export interface Env {
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  WEBHOOK_SECRET: string;
  CORS_ORIGIN: string;
  NODE_ENV: string;
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const str = (key: string, fallback: string) => {
    const value = raw[key];
    return typeof value === 'string' && value !== '' ? value : fallback;
  };
  const env: Env = {
    PORT: Number(str('PORT', '3001')),
    DATABASE_URL: str('DATABASE_URL', 'postgres://postgres:postgres@localhost:5432/loja'),
    JWT_SECRET: str('JWT_SECRET', 'dev-jwt-secret'),
    WEBHOOK_SECRET: str('WEBHOOK_SECRET', 'dev-webhook-secret'),
    CORS_ORIGIN: str('CORS_ORIGIN', 'http://localhost:3000'),
    NODE_ENV: str('NODE_ENV', 'development'),
  };
  if (!Number.isInteger(env.PORT) || env.PORT <= 0) {
    throw new Error('PORT inválida');
  }
  if (env.NODE_ENV === 'production') {
    for (const key of ['JWT_SECRET', 'WEBHOOK_SECRET', 'DATABASE_URL'] as const) {
      if (!raw[key]) throw new Error(`Variável de ambiente obrigatória em produção: ${key}`);
    }
  }
  return env;
}
