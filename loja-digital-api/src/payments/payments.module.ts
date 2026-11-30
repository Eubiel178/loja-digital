import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersModule } from '../orders/orders.module';
import { Payment } from './payment.entity';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { stripeClientProvider } from './stripe-client.provider';
import { StripeWebhookController } from './stripe-webhook.controller';
import { StripeWebhookGuard } from './stripe-webhook.guard';

@Module({
  imports: [OrdersModule, TypeOrmModule.forFeature([Payment])],
  controllers: [PaymentsController, StripeWebhookController],
  providers: [PaymentsService, StripeWebhookGuard, stripeClientProvider],
})
export class PaymentsModule {}
