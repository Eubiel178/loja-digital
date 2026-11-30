import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { WebhookSignatureGuard } from './webhook-signature.guard';
import { WebhooksController } from './webhooks.controller';

@Module({
  imports: [OrdersModule],
  controllers: [WebhooksController],
  providers: [WebhookSignatureGuard],
})
export class WebhooksModule {}
