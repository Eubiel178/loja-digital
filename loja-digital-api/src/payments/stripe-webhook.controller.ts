import { Controller, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import Stripe from 'stripe';
import { PaymentsService } from './payments.service';
import { StripeWebhookGuard } from './stripe-webhook.guard';

@ApiTags('webhooks')
@Controller('webhooks')
export class StripeWebhookController {
  constructor(private readonly payments: PaymentsService) {}

  // Guard runs before the handler, so a bad signature is 401 regardless of the event payload.
  @Post('stripe')
  @HttpCode(200)
  @UseGuards(StripeWebhookGuard)
  @ApiHeader({ name: 'stripe-signature', description: 'Assinatura HMAC da Stripe sobre o corpo bruto' })
  @ApiResponse({ status: 200, description: '{ received: true } (idempotente; outros tipos de evento são apenas reconhecidos)' })
  @ApiResponse({ status: 401, description: 'Assinatura inválida' })
  async stripeWebhook(@Req() req: Request & { stripeEvent: Stripe.Event }) {
    const event = req.stripeEvent;
    if (event.type === 'checkout.session.completed') {
      await this.payments.handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
    }
    return { received: true };
  }
}
