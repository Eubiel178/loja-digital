import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { OrderList } from './index';

vi.mock('@/components', () => {
  const Pass = ({ children, className }: any) => <div className={className}>{children}</div>;
  return {
    Card: { Root: Pass, Content: Pass },
    Text: Pass,
    PriceTag: () => null,
    EmptyState: ({ title }: any) => <p>{title}</p>,
  };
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

it('highlights only the order matching highlightOrderId', () => {
  render(
    <OrderList
      orders={[
        { ...base, id: 1, status: 'paid' },
        { ...base, id: 2, status: 'paid' },
      ]}
      highlightOrderId={2}
    />,
  );
  const [first, second] = screen.getAllByRole('listitem');
  expect(first.firstElementChild).not.toHaveClass('ring-success');
  expect(second.firstElementChild).toHaveClass('ring-success');
});
