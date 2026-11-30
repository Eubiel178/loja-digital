import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Payment } from '../payments/payment.entity';
import { Product } from '../products/product.entity';
import { Order } from './order.entity';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  const orders = { findOneBy: jest.fn(), update: jest.fn(), find: jest.fn() };
  const payments = { find: jest.fn() };
  const build = () =>
    new OrdersService(
      orders as unknown as Repository<Order>,
      {} as Repository<Product>,
      payments as unknown as Repository<Payment>,
    );

  beforeEach(() => jest.clearAllMocks());

  it('markPaid: 404 for an unknown order, no ownership filter', async () => {
    orders.findOneBy.mockResolvedValue(null);
    await expect(build().markPaid(99)).rejects.toThrow(NotFoundException);
    expect(orders.findOneBy).toHaveBeenCalledWith({ id: 99 });
  });

  it('markPaid: 404 for an order that belongs to another user', async () => {
    orders.findOneBy.mockResolvedValue(null);
    await expect(build().markPaid(10, 1)).rejects.toThrow(NotFoundException);
    expect(orders.findOneBy).toHaveBeenCalledWith({ id: 10, userId: 1 });
    expect(orders.update).not.toHaveBeenCalled();
  });

  it('markPaid: updates only pending orders (conditional UPDATE)', async () => {
    orders.findOneBy.mockResolvedValue({ id: 10, userId: 1 });
    await expect(build().markPaid(10, 1)).resolves.toEqual({ id: 10, status: 'paid' });
    expect(orders.update).toHaveBeenCalledWith({ id: 10, status: 'pending' }, { status: 'paid' });
  });

  it('findByUser: merges each order with its latest payment', async () => {
    orders.find.mockResolvedValue([
      { id: 2, productId: 1, product: { name: 'B', priceCents: 200 }, status: 'paid', createdAt: new Date('2024-01-02') },
      { id: 1, productId: 1, product: { name: 'A', priceCents: 100 }, status: 'pending', createdAt: new Date('2024-01-01') },
    ]);
    // order 2 has two payments (an earlier expired one and the paid one); findByUser must pick the latest (id 20).
    payments.find.mockResolvedValue([
      { id: 20, orderId: 2, status: 'paid', checkoutUrl: 'https://stripe/cs_2' },
      { id: 10, orderId: 2, status: 'expired', checkoutUrl: 'https://stripe/cs_old' },
    ]);

    const result = await build().findByUser(1);

    expect(result).toEqual([
      expect.objectContaining({
        id: 2,
        status: 'paid',
        payment: { status: 'paid', checkoutUrl: 'https://stripe/cs_2' },
      }),
      expect.objectContaining({ id: 1, status: 'pending' }),
    ]);
    expect(result[1]).not.toHaveProperty('payment');
  });

  it('findByUser: skips the payments query when there are no orders', async () => {
    orders.find.mockResolvedValue([]);
    await expect(build().findByUser(1)).resolves.toEqual([]);
    expect(payments.find).not.toHaveBeenCalled();
  });
});
