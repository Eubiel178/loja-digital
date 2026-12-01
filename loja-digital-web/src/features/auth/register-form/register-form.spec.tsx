import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { RegisterForm } from './index';

const push = vi.fn();
const api = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
vi.mock('@/lib', () => ({
  apiClient: (...a: unknown[]) => api(...a),
  errorMessages: () => ['email inválido', 'senha curta'],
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

it('registers and goes home', async () => {
  api.mockResolvedValueOnce({});
  render(<RegisterForm />);
  await submit();
  await waitFor(() => expect(push).toHaveBeenCalledWith('/'));
});

it('lists every validation message', async () => {
  api.mockRejectedValueOnce(new Error('x'));
  render(<RegisterForm />);
  await submit();
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('email inválido');
  expect(alert).toHaveTextContent('senha curta');
});
