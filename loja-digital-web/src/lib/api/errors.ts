export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Nest error body: message is string | string[]. */
export function extractMessages(body: unknown, fallback = 'Algo deu errado. Tente novamente.'): string[] {
  const m = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(m)) return m.length ? m.map(String) : [fallback];
  if (typeof m === 'string' && m) return [m];
  return [fallback];
}

/** Messages to show for any thrown value. */
export function errorMessages(err: unknown): string[] {
  return err instanceof ApiError ? err.message.split('\n') : extractMessages(null);
}
