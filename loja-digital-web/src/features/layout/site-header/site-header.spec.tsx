import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SiteHeader } from './index';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@/lib', () => ({ apiClient: vi.fn() }));
vi.mock('@/components', () => ({
  Button: ({ children, asChild: _a, variant: _v, size: _s, ...p }: any) => (_a ? <>{children}</> : <button {...p}>{children}</button>),
  Container: ({ children }: any) => <div>{children}</div>,
  ThemeToggle: () => null,
  useToast: () => ({ toast: vi.fn() }),
}));

it('shows login links when logged out', () => {
  render(<SiteHeader loggedIn={false} />);
  expect(screen.getByText('Entrar')).toBeInTheDocument();
  expect(screen.queryByText('Sair')).toBeNull();
});

it('shows logout when logged in', () => {
  render(<SiteHeader loggedIn />);
  expect(screen.getByText('Sair')).toBeInTheDocument();
});
