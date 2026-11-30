import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { Product } from '../products/product.entity';
import { Order } from './order.entity';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  const orders = { findOneBy: jest.fn(), update: jest.fn() };
  const build = (nodeEnv: string) =>
    new OrdersService(
      orders as unknown as Repository<Order>,
      {} as Repository<Product>,
      { get: () => nodeEnv } as unknown as ConfigService,
    );

  beforeEach(() => jest.clearAllMocks());

  it('simulatePayment: 403 in production, without touching the database', async () => {
    await expect(build('production').simulatePayment(1, 10)).rejects.toThrow(ForbiddenException);
    expect(orders.findOneBy).not.toHaveBeenCalled();
  });

  it('simulatePayment: 404 for an order that belongs to another user', async () => {
    orders.findOneBy.mockResolvedValue(null);
    await expect(build('development').simulatePayment(1, 10)).rejects.toThrow(NotFoundException);
    expect(orders.findOneBy).toHaveBeenCalledWith({ id: 10, userId: 1 });
    expect(orders.update).not.toHaveBeenCalled();
  });

  it('simulatePayment: updates only pending orders (conditional UPDATE)', async () => {
    orders.findOneBy.mockResolvedValue({ id: 10, userId: 1 });
    await expect(build('development').simulatePayment(1, 10)).resolves.toEqual({ id: 10, status: 'paid' });
    expect(orders.update).toHaveBeenCalledWith({ id: 10, status: 'pending' }, { status: 'paid' });
  });

  it('markPaid (webhook): 404 for an unknown order, no ownership filter', async () => {
    orders.findOneBy.mockResolvedValue(null);
    await expect(build('production').markPaid(99)).rejects.toThrow(NotFoundException);
    expect(orders.findOneBy).toHaveBeenCalledWith({ id: 99 });
  });
});
