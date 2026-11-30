import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { StripeWebhookGuard } from './stripe-webhook.guard';

// generateTestHeaderString/constructEvent are pure local crypto — no network call, safe for CI.
const stripe = new Stripe('sk_test_fake');
const SECRET = 'whsec_test';
const payload = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });

const guard = new StripeWebhookGuard(stripe, { get: () => SECRET } as unknown as ConfigService);

// No default value for rawBody: a JS default parameter also kicks in when the
// argument is explicitly `undefined`, which would silently hide the "missing body" case.
const ctx = (signature: string | undefined, rawBody: Buffer | undefined) => {
  const req: Record<string, unknown> = { headers: { 'stripe-signature': signature }, rawBody };
  return { switchToHttp: () => ({ getRequest: () => req }) } as unknown as ExecutionContext;
};
const rawBody = Buffer.from(payload);

describe('StripeWebhookGuard', () => {
  it('accepts a valid signature and attaches the parsed event to the request', () => {
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET });
    const context = ctx(signature, rawBody);

    expect(guard.canActivate(context)).toBe(true);
    expect((context.switchToHttp().getRequest() as { stripeEvent: Stripe.Event }).stripeEvent.type).toBe(
      'checkout.session.completed',
    );
  });

  it('rejects a signature made with another secret', () => {
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: 'other' });
    expect(() => guard.canActivate(ctx(signature, rawBody))).toThrow(UnauthorizedException);
  });

  it('rejects a signature for a different body', () => {
    const signature = stripe.webhooks.generateTestHeaderString({ payload: '{"id":"evt_2"}', secret: SECRET });
    expect(() => guard.canActivate(ctx(signature, rawBody))).toThrow(UnauthorizedException);
  });

  it('rejects a missing signature header', () => {
    expect(() => guard.canActivate(ctx(undefined, rawBody))).toThrow(UnauthorizedException);
  });

  it('rejects when the raw body is missing', () => {
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET });
    expect(() => guard.canActivate(ctx(signature, undefined))).toThrow(UnauthorizedException);
  });
});
