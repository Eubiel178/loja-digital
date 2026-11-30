import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../products/product.entity';
import { Order } from './order.entity';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly config: ConfigService,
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
    return orders.map((o) => ({
      id: o.id,
      productId: o.productId,
      productName: o.product.name,
      priceCents: o.product.priceCents,
      status: o.status,
      createdAt: o.createdAt,
    }));
  }

  async simulatePayment(userId: number, orderId: number) {
    if (this.config.get('NODE_ENV') === 'production') {
      throw new ForbiddenException('Simulação de pagamento indisponível em produção');
    }
    return this.markPaid(orderId, userId);
  }

  /** Idempotent: only pending orders are updated. When userId is given, the order must belong to that user. */
  async markPaid(orderId: number, userId?: number) {
    const order = await this.orders.findOneBy({ id: orderId, ...(userId !== undefined && { userId }) });
    if (!order) throw new NotFoundException('Pedido não encontrado');
    await this.orders.update({ id: orderId, status: 'pending' }, { status: 'paid' });
    return { id: orderId, status: 'paid' as const };
  }
}
