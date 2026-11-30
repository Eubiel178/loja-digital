import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { PayButton } from './index';

const refresh = vi.fn();
const api = vi.fn().mockResolvedValue({});
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/lib', () => ({ apiClient: (...a: unknown[]) => api(...a), errorMessages: () => ['erro'] }));
vi.mock('@/components', () => ({
  Button: ({ children, loading: _l, ...p }: any) => <button {...p}>{children}</button>,
  useToast: () => ({ toast: vi.fn() }),
}));

it('posts simulate-payment and refreshes', async () => {
  render(<PayButton orderId={5} />);
  await userEvent.click(screen.getByText('Simular pagamento'));
  await waitFor(() => expect(refresh).toHaveBeenCalled());
  expect(api).toHaveBeenCalledWith('/orders/5/simulate-payment', { method: 'POST' });
});
