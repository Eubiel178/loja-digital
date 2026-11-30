import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { OrderList } from './index';

vi.mock('@/components', () => {
  const Pass = ({ children }: any) => <div>{children}</div>;
  return { Card: Pass, CardContent: Pass, Text: Pass, PriceTag: () => null, EmptyState: ({ title }: any) => <p>{title}</p> };
});
vi.mock('@/features/orders/order-status-badge', () => ({ OrderStatusBadge: ({ status }: any) => <i>{status}</i> }));
vi.mock('@/features/orders/pay-button', () => ({ PayButton: () => <button>pagar</button> }));

const base = { productId: 1, productName: 'P', priceCents: 100, createdAt: '2024-01-01T00:00:00Z' };

it('shows pay button only for pending', () => {
  render(<OrderList orders={[{ ...base, id: 1, status: 'pending' }, { ...base, id: 2, status: 'paid' }]} />);
  expect(screen.getAllByText('pagar')).toHaveLength(1);
});

it('shows empty state', () => {
  render(<OrderList orders={[]} />);
  expect(screen.getByText('Você ainda não fez pedidos')).toBeInTheDocument();
});
