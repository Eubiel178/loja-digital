import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { BuyButton } from './index';

const push = vi.fn();
const api = vi.fn().mockResolvedValue({});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/lib', () => ({ apiClient: (...a: unknown[]) => api(...a), errorMessages: () => ['erro'] }));
vi.mock('@/components', () => ({
  Button: ({ children, loading: _l, ...p }: any) => <button {...p}>{children}</button>,
  useToast: () => ({ toast: vi.fn() }),
}));

it('creates the order and goes to /orders', async () => {
  render(<BuyButton productId={3} loggedIn />);
  await userEvent.click(screen.getByText('Comprar'));
  await waitFor(() => expect(push).toHaveBeenCalledWith('/orders'));
  expect(api).toHaveBeenCalledWith('/orders', { method: 'POST', body: { productId: 3 } });
});

it('sends anonymous users to login', async () => {
  render(<BuyButton productId={3} loggedIn={false} />);
  await userEvent.click(screen.getByText('Comprar'));
  expect(push).toHaveBeenCalledWith('/login?next=%2Fproducts%2F3');
});
