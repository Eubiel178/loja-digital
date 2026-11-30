import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { OrderStatusBadge } from './index';

vi.mock('@/components', () => ({ Badge: ({ children }: any) => <span>{children}</span> }));

it('labels statuses', () => {
  const { rerender } = render(<OrderStatusBadge status="paid" />);
  expect(screen.getByText('Pago')).toBeInTheDocument();
  rerender(<OrderStatusBadge status="pending" />);
  expect(screen.getByText('Pendente')).toBeInTheDocument();
});
