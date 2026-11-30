import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { STRIPE_CLIENT } from './stripe-client.provider';

@Injectable()
export class StripeWebhookGuard implements CanActivate {
  constructor(
    @Inject(STRIPE_CLIENT) private readonly stripe: Stripe,
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const signature = req.headers['stripe-signature'];
    const rawBody: Buffer | undefined = req.rawBody;
    if (typeof signature !== 'string' || !rawBody) {
      throw new UnauthorizedException('Assinatura inválida');
    }
    try {
      req.stripeEvent = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.config.get<string>('STRIPE_WEBHOOK_SECRET')!,
      );
    } catch {
      throw new UnauthorizedException('Assinatura inválida');
    }
    return true;
  }
}
