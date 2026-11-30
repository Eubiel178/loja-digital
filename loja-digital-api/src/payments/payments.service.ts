import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import Stripe from 'stripe';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { OrdersService } from '../orders/orders.service';
import { Payment } from './payment.entity';
import { STRIPE_CLIENT } from './stripe-client.provider';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly orders: OrdersService,
    @Inject(STRIPE_CLIENT) private readonly stripe: Stripe,
    private readonly config: ConfigService,
  ) {}

  async createCheckout(userId: number, orderId: number) {
    const order = await this.orders.findOwnedWithProduct(userId, orderId);
    if (!order) throw new NotFoundException('Pedido não encontrado');
    if (order.status === 'paid') throw new ConflictException('Pedido já pago');

    // `null` means "already paid" — signaled this way, not by throwing, because throwing
    // inside the transaction would roll back the markPaymentPaid() call a couple of lines
    // below it, undoing the very thing that just confirmed the order was paid.
    const result = await this.dataSource.transaction(async (manager) => {
      // Serializes concurrent checkout attempts for the same order (double click, retried
      // request): without this, two requests can both see "no open session" and each create
      // a real Stripe session — i.e. the customer could end up charged twice.
      await manager.query('SELECT pg_advisory_xact_lock($1)', [orderId]);

      const payments = manager.getRepository(Payment);

      // Re-read under the lock: the order could have been paid (by the webhook) in the gap
      // between the ownership check above and acquiring the lock here.
      const existing = await payments.findOne({ where: { orderId }, order: { id: 'DESC' } });
      if (existing?.status === 'paid') return null;

      // Stripe already has an answer for this order's last session: don't start a second charge.
      if (existing) {
        const session = await this.stripe.checkout.sessions.retrieve(existing.externalId);
        if (session.payment_status === 'paid') {
          // Paid at Stripe but our webhook hasn't landed yet (e.g. retrying after it failed).
          await this.markPaymentPaid(existing, session, manager);
          return null;
        }
        if (session.status === 'open') return { checkoutUrl: existing.checkoutUrl! };
        await payments.update(existing.id, { status: 'expired' });
      }

      const webUrl = this.config.get<string>('WEB_URL');
      const session = await this.stripe.checkout.sessions.create({
        mode: 'payment',
        allowed_payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'brl',
              product_data: { name: order.product.name },
              unit_amount: order.product.priceCents,
            },
            quantity: 1,
          },
        ],
        metadata: { orderId: String(orderId) },
        // `paid` lets the orders page check GET /orders/:id/payment on return, so the list
        // reflects the payment immediately even if the webhook is delayed or fails.
        success_url: `${webUrl}/orders?paid=${orderId}`,
        cancel_url: `${webUrl}/orders`,
      });

      await payments.save(
        payments.create({
          orderId,
          provider: 'stripe',
          externalId: session.id,
          amountCents: order.product.priceCents,
          status: 'created',
          checkoutUrl: session.url,
          rawResponse: session,
        }),
      );

      return { checkoutUrl: session.url! };
    });

    if (!result) throw new ConflictException('Pedido já pago');
    return result;
  }

  async getPaymentStatus(userId: number, orderId: number) {
    const order = await this.orders.findOwnedWithProduct(userId, orderId);
    if (!order) throw new NotFoundException('Pedido não encontrado');

    const payment = await this.payments.findOne({ where: { orderId }, order: { id: 'DESC' } });
    if (!payment) throw new NotFoundException('Nenhum pagamento iniciado para este pedido');

    // Covers the race between the browser returning from Checkout and the webhook arriving.
    if (payment.status !== 'paid') {
      const session = await this.stripe.checkout.sessions.retrieve(payment.externalId);
      if (session.payment_status === 'paid') await this.markPaymentPaid(payment, session);
    }

    return { status: payment.status, checkoutUrl: payment.checkoutUrl };
  }

  async handleCheckoutCompleted(session: Stripe.Checkout.Session) {
    if (session.payment_status !== 'paid') return;
    const payment = await this.payments.findOne({ where: { externalId: session.id } });
    if (!payment) return;
    await this.markPaymentPaid(payment, session);
  }

  /**
   * Marks both the order and the payment row paid. Runs in its own transaction unless a
   * `manager` from an outer one is passed in, so the two updates can never land on different
   * sides of a crash (orders.service.markPaid is idempotent, so retrying either is safe).
   */
  private async markPaymentPaid(payment: Payment, session: Stripe.Checkout.Session, manager?: EntityManager): Promise<void> {
    if (!manager) return this.dataSource.transaction((m) => this.markPaymentPaid(payment, session, m));

    await this.orders.markPaid(payment.orderId, undefined, manager);
    await manager.getRepository(Payment).update(payment.id, { status: 'paid', paidAt: new Date(), rawResponse: session });
    payment.status = 'paid';
  }
}
