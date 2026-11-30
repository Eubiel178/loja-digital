import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { WebhookSignatureGuard } from './webhook-signature.guard';

const SECRET = 'test-secret';
const body = Buffer.from(JSON.stringify({ orderId: 1 }));
const sign = (buf: Buffer, secret = SECRET) => createHmac('sha256', secret).update(buf).digest('hex');

const guard = new WebhookSignatureGuard({ get: () => SECRET } as unknown as ConfigService);
const ctx = (signature: string | undefined, rawBody: Buffer | undefined = body) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ headers: { 'x-signature': signature }, rawBody }) }),
  }) as unknown as ExecutionContext;

describe('WebhookSignatureGuard', () => {
  it('accepts a valid signature', () => {
    expect(guard.canActivate(ctx(sign(body)))).toBe(true);
  });

  it('rejects a signature made with another secret', () => {
    expect(() => guard.canActivate(ctx(sign(body, 'other')))).toThrow(UnauthorizedException);
  });

  it('rejects a signature for a different body', () => {
    expect(() => guard.canActivate(ctx(sign(Buffer.from('{"orderId":2}'))))).toThrow(UnauthorizedException);
  });

  it('rejects signatures with a different length without throwing a RangeError', () => {
    expect(() => guard.canActivate(ctx('abcd'))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(ctx(sign(body) + '00'))).toThrow(UnauthorizedException);
  });

  it('rejects a missing header or missing raw body', () => {
    expect(() => guard.canActivate(ctx(undefined))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(ctx(sign(body), null as unknown as undefined))).toThrow(UnauthorizedException);
  });
});
