import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { LoginForm } from './index';

const push = vi.fn();
const api = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
vi.mock('@/lib', () => ({
  apiClient: (...a: unknown[]) => api(...a),
  errorMessages: () => ['Credenciais inválidas'],
  safeNext: (v?: string) => v ?? '/',
}));
vi.mock('@/components', () => ({
  Alert: ({ children }: any) => <div role="alert">{children}</div>,
  Button: ({ children, loading: _l, fullWidth: _f, ...p }: any) => <button {...p}>{children}</button>,
  FormField: ({ children }: any) => <div>{children}</div>,
  Input: (p: any) => <input {...p} />,
  LayoutGroup: ({ children }: any) => <div>{children}</div>,
  useToast: () => ({ toast: vi.fn() }),
}));

async function submit() {
  await userEvent.type(document.querySelector('input[name=email]')!, 'a@b.com');
  await userEvent.type(document.querySelector('input[name=password]')!, '12345678');
  await userEvent.click(screen.getByRole('button'));
}

it('submits and navigates to next', async () => {
  api.mockResolvedValueOnce({});
  render(<LoginForm next="/orders" />);
  await submit();
  await waitFor(() => expect(push).toHaveBeenCalledWith('/orders'));
});

it('shows API errors', async () => {
  api.mockRejectedValueOnce(new Error('x'));
  render(<LoginForm />);
  await submit();
  expect(await screen.findByRole('alert')).toHaveTextContent('Credenciais inválidas');
});
