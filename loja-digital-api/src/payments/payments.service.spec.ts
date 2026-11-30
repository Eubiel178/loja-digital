import { ConflictException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { DataSource, Repository } from 'typeorm';
import { OrdersService } from '../orders/orders.service';
import { Payment } from './payment.entity';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  const payments = { findOne: jest.fn(), save: jest.fn(), create: jest.fn((x) => x), update: jest.fn() };
  const orders = { findOwnedWithProduct: jest.fn(), markPaid: jest.fn() };
  const stripe = { checkout: { sessions: { create: jest.fn(), retrieve: jest.fn() } } };
  const config = { get: (key: string) => (key === 'WEB_URL' ? 'http://localhost:3000' : undefined) };
  // The real transaction/advisory-lock plumbing needs a real Postgres (covered by the e2e
  // suite); here `transaction()` just runs the callback with a manager backed by the same
  // mocked `payments` repo, so the business logic above it can be tested in isolation.
  const manager = { query: jest.fn(), getRepository: () => payments };
  const dataSource = { transaction: (cb: (m: unknown) => unknown) => cb(manager) };

  const build = () =>
    new PaymentsService(
      payments as unknown as Repository<Payment>,
      dataSource as unknown as DataSource,
      orders as unknown as OrdersService,
      stripe as unknown as Stripe,
      config as unknown as ConfigService,
    );

  beforeEach(() => jest.clearAllMocks());

  describe('createCheckout', () => {
    it('404 when the order does not exist or is not owned by the user', async () => {
      orders.findOwnedWithProduct.mockResolvedValue(null);
      await expect(build().createCheckout(1, 99)).rejects.toThrow(NotFoundException);
    });

    it('409 when the order is already paid', async () => {
      orders.findOwnedWithProduct.mockResolvedValue({ id: 1, status: 'paid', product: { name: 'X', priceCents: 100 } });
      await expect(build().createCheckout(1, 1)).rejects.toThrow(ConflictException);
    });

    it('409 when the webhook paid the order between the ownership check and the lock', async () => {
      // findOwnedWithProduct read a stale 'pending' order; the payment row (read under the
      // lock, so always current) shows the webhook already got there first.
      orders.findOwnedWithProduct.mockResolvedValue({ id: 1, status: 'pending', product: { name: 'X', priceCents: 100 } });
      payments.findOne.mockResolvedValue({ status: 'paid' });

      await expect(build().createCheckout(1, 1)).rejects.toThrow(ConflictException);

      expect(stripe.checkout.sessions.retrieve).not.toHaveBeenCalled();
      expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
    });

    it('creates a new session and persists the payment when none exists', async () => {
      orders.findOwnedWithProduct.mockResolvedValue({ id: 1, status: 'pending', product: { name: 'E-book', priceCents: 4990 } });
      payments.findOne.mockResolvedValue(null);
      stripe.checkout.sessions.create.mockResolvedValue({ id: 'cs_1', url: 'https://stripe.test/cs_1' });

      const result = await build().createCheckout(7, 1);

      expect(result).toEqual({ checkoutUrl: 'https://stripe.test/cs_1' });
      expect(stripe.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'payment',
          success_url: 'http://localhost:3000/orders?paid=1',
          metadata: { orderId: '1' },
        }),
      );
      expect(payments.save).toHaveBeenCalledWith(
        expect.objectContaining({ orderId: 1, externalId: 'cs_1', amountCents: 4990, status: 'created' }),
      );
      expect(manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock($1)', [1]);
    });

    it('reuses the last session while Stripe still reports it open', async () => {
      orders.findOwnedWithProduct.mockResolvedValue({ id: 1, status: 'pending', product: { name: 'E-book', priceCents: 4990 } });
      payments.findOne.mockResolvedValue({ externalId: 'cs_old', status: 'created', checkoutUrl: 'https://stripe.test/cs_old' });
      stripe.checkout.sessions.retrieve.mockResolvedValue({ status: 'open' });

      const result = await build().createCheckout(7, 1);

      expect(result).toEqual({ checkoutUrl: 'https://stripe.test/cs_old' });
      expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
    });

    it('409 and marks the order paid when Stripe already confirmed payment for the last session', async () => {
      orders.findOwnedWithProduct.mockResolvedValue({ id: 1, status: 'pending', product: { name: 'E-book', priceCents: 4990 } });
      payments.findOne.mockResolvedValue({ id: 5, orderId: 1, externalId: 'cs_old', status: 'created', checkoutUrl: 'https://stripe.test/cs_old' });
      stripe.checkout.sessions.retrieve.mockResolvedValue({ status: 'complete', payment_status: 'paid' });

      await expect(build().createCheckout(7, 1)).rejects.toThrow(ConflictException);

      expect(orders.markPaid).toHaveBeenCalledWith(1, undefined, manager);
      expect(payments.update).toHaveBeenCalledWith(5, expect.objectContaining({ status: 'paid' }));
      expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
    });

    it('creates a new session and marks the old one expired once it is no longer open', async () => {
      orders.findOwnedWithProduct.mockResolvedValue({ id: 1, status: 'pending', product: { name: 'E-book', priceCents: 4990 } });
      payments.findOne.mockResolvedValue({ id: 5, externalId: 'cs_old', status: 'created', checkoutUrl: 'https://stripe.test/cs_old' });
      stripe.checkout.sessions.retrieve.mockResolvedValue({ status: 'expired' });
      stripe.checkout.sessions.create.mockResolvedValue({ id: 'cs_new', url: 'https://stripe.test/cs_new' });

      const result = await build().createCheckout(7, 1);

      expect(result).toEqual({ checkoutUrl: 'https://stripe.test/cs_new' });
      expect(payments.update).toHaveBeenCalledWith(5, { status: 'expired' });
    });
  });

  describe('getPaymentStatus', () => {
    it('404 when the order does not exist or is not owned by the user', async () => {
      orders.findOwnedWithProduct.mockResolvedValue(null);
      await expect(build().getPaymentStatus(1, 99)).rejects.toThrow(NotFoundException);
    });

    it('404 when no payment was ever started for the order', async () => {
      orders.findOwnedWithProduct.mockResolvedValue({ id: 1, status: 'pending' });
      payments.findOne.mockResolvedValue(null);
      await expect(build().getPaymentStatus(1, 1)).rejects.toThrow(NotFoundException);
    });

    it('marks the order paid if Stripe confirms payment before the webhook arrives', async () => {
      orders.findOwnedWithProduct.mockResolvedValue({ id: 1, status: 'pending' });
      payments.findOne.mockResolvedValue({ id: 5, orderId: 1, status: 'created', checkoutUrl: 'https://stripe.test/cs_1' });
      stripe.checkout.sessions.retrieve.mockResolvedValue({ payment_status: 'paid' });

      const result = await build().getPaymentStatus(1, 1);

      expect(orders.markPaid).toHaveBeenCalledWith(1, undefined, manager);
      expect(payments.update).toHaveBeenCalledWith(5, expect.objectContaining({ status: 'paid' }));
      expect(result).toEqual({ status: 'paid', checkoutUrl: 'https://stripe.test/cs_1' });
    });

    it('does not re-check Stripe once the payment is already recorded as paid', async () => {
      orders.findOwnedWithProduct.mockResolvedValue({ id: 1, status: 'paid' });
      payments.findOne.mockResolvedValue({ id: 5, orderId: 1, status: 'paid', checkoutUrl: 'https://stripe.test/cs_1' });

      const result = await build().getPaymentStatus(1, 1);

      expect(stripe.checkout.sessions.retrieve).not.toHaveBeenCalled();
      expect(result).toEqual({ status: 'paid', checkoutUrl: 'https://stripe.test/cs_1' });
    });
  });

  describe('handleCheckoutCompleted', () => {
    it('marks the order and the payment as paid', async () => {
      payments.findOne.mockResolvedValue({ id: 5, orderId: 10 });

      await build().handleCheckoutCompleted({ id: 'cs_1', payment_status: 'paid' } as Stripe.Checkout.Session);

      expect(orders.markPaid).toHaveBeenCalledWith(10, undefined, manager);
      expect(payments.update).toHaveBeenCalledWith(5, expect.objectContaining({ status: 'paid' }));
    });

    it('ignores an unknown session (acked by the controller, nothing local to update)', async () => {
      payments.findOne.mockResolvedValue(null);
      await build().handleCheckoutCompleted({ id: 'cs_1', payment_status: 'paid' } as Stripe.Checkout.Session);
      expect(orders.markPaid).not.toHaveBeenCalled();
    });

    it('ignores an async payment method that has not settled yet', async () => {
      await build().handleCheckoutCompleted({ id: 'cs_1', payment_status: 'unpaid' } as Stripe.Checkout.Session);
      expect(payments.findOne).not.toHaveBeenCalled();
      expect(orders.markPaid).not.toHaveBeenCalled();
    });
  });
});
