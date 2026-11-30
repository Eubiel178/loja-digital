import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ProductCard } from './index';

vi.mock('@/components', () => {
  const Pass = ({ children }: any) => <div>{children}</div>;
  return {
    Button: ({ children }: any) => <>{children}</>,
    Card: Pass, CardContent: Pass, CardDescription: Pass, CardFooter: Pass, CardHeader: Pass, CardTitle: Pass,
    PriceTag: ({ cents }: any) => <span>{cents}</span>,
  };
});

it('renders name and link to detail', () => {
  render(<ProductCard product={{ id: 7, name: 'Curso', description: 'desc', priceCents: 1990 }} />);
  expect(screen.getByText('Curso')).toBeInTheDocument();
  expect(screen.getByRole('link')).toHaveAttribute('href', '/products/7');
});
