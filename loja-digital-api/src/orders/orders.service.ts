import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { Payment } from '../payments/payment.entity';
import { Product } from '../products/product.entity';
import { Order } from './order.entity';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
  ) {}

  async create(userId: number, productId: number) {
    if (!(await this.products.existsBy({ id: productId }))) {
      throw new NotFoundException('Produto não encontrado');
    }
    const order = await this.orders.save(this.orders.create({ userId, productId, status: 'pending' }));
    return { id: order.id, productId: order.productId, status: order.status };
  }

  async findByUser(userId: number) {
    const orders = await this.orders.find({
      where: { userId },
      relations: { product: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    if (orders.length === 0) return [];

    // Latest payment per order (an expired/abandoned session can leave more than one row).
    const payments = await this.payments.find({
      where: { orderId: In(orders.map((o) => o.id)) },
      order: { id: 'DESC' },
    });
    const latestPayment = new Map<number, Payment>();
    for (const payment of payments) {
      if (!latestPayment.has(payment.orderId)) latestPayment.set(payment.orderId, payment);
    }

    return orders.map((o) => {
      const payment = latestPayment.get(o.id);
      return {
        id: o.id,
        productId: o.productId,
        productName: o.product.name,
        priceCents: o.product.priceCents,
        status: o.status,
        createdAt: o.createdAt,
        ...(payment && { payment: { status: payment.status, checkoutUrl: payment.checkoutUrl } }),
      };
    });
  }

  /** Order owned by the user, with its product loaded (used to start/check a Stripe checkout). */
  async findOwnedWithProduct(userId: number, orderId: number) {
    return this.orders.findOne({ where: { id: orderId, userId }, relations: { product: true } });
  }

  /**
   * Idempotent: only pending orders are updated. When userId is given, the order must belong
   * to that user. Pass `manager` to run as part of a caller's transaction (e.g. alongside the
   * matching `payments` row update, so the two never land on different sides of a crash).
   */
  async markPaid(orderId: number, userId?: number, manager?: EntityManager) {
    const orders = manager ? manager.getRepository(Order) : this.orders;
    const order = await orders.findOneBy({ id: orderId, ...(userId !== undefined && { userId }) });
    if (!order) throw new NotFoundException('Pedido não encontrado');
    await orders.update({ id: orderId, status: 'pending' }, { status: 'paid' });
    return { id: orderId, status: 'paid' as const };
  }
}
