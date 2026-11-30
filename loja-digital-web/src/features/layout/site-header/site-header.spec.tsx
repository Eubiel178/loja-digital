import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { SiteHeader } from './index';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@/lib', () => ({ apiClient: vi.fn() }));
vi.mock('@/components', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components')>();
  return {
    ...actual,
    Button: ({ children, asChild: _a, variant: _v, size: _s, ...p }: any) => (_a ? <>{children}</> : <button {...p}>{children}</button>),
    Container: ({ children }: any) => <div>{children}</div>,
    ThemeToggle: () => null,
    useToast: () => ({ toast: vi.fn() }),
  };
});

it('shows login links when logged out', () => {
  render(<SiteHeader loggedIn={false} />);
  expect(screen.getByText('Entrar')).toBeInTheDocument();
  expect(screen.queryByText('Sair')).toBeNull();
});

it('shows logout when logged in', () => {
  render(<SiteHeader loggedIn />);
  expect(screen.getByText('Sair')).toBeInTheDocument();
});

it('opens the mobile menu with the same links and closes with Escape', async () => {
  render(<SiteHeader loggedIn={false} />);

  expect(screen.queryByRole('dialog')).toBeNull();

  await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

  const dialog = screen.getByRole('dialog', { name: 'Menu' });
  expect(within(dialog).getByText('Entrar')).toBeInTheDocument();
  expect(within(dialog).getByText('Cadastrar')).toBeInTheDocument();

  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
});
