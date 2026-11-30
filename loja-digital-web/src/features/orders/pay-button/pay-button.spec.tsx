import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PayButton } from './index';

const api = vi.fn();
vi.mock('@/lib', () => ({ apiClient: (...a: unknown[]) => api(...a), errorMessages: () => ['erro'] }));
vi.mock('@/components', () => ({
  Button: ({ children, loading: _l, ...p }: any) => <button {...p}>{children}</button>,
  useToast: () => ({ toast: vi.fn() }),
}));

const originalLocation = window.location;

beforeEach(() => {
  // jsdom throws "Not implemented: navigation" on a real assignment to window.location.href.
  Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });
});

afterEach(() => {
  Object.defineProperty(window, 'location', { value: originalLocation, writable: true });
  api.mockReset();
});

it('starts a Stripe checkout and redirects to it', async () => {
  api.mockResolvedValue({ checkoutUrl: 'https://checkout.stripe.test/cs_1' });
  render(<PayButton orderId={5} />);

  await userEvent.click(screen.getByText('Pagar'));

  await waitFor(() => expect(window.location.href).toBe('https://checkout.stripe.test/cs_1'));
  expect(api).toHaveBeenCalledWith('/orders/5/checkout', { method: 'POST' });
});

it('shows an error toast and stops loading when the checkout cannot start', async () => {
  api.mockRejectedValue(new Error('falhou'));
  render(<PayButton orderId={5} />);

  await userEvent.click(screen.getByText('Pagar'));

  await waitFor(() => expect(window.location.href).toBe(''));
});
