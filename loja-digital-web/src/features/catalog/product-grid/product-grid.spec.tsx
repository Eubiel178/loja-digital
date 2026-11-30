import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ProductGrid } from './index';

vi.mock('@/components', () => ({ EmptyState: ({ title }: any) => <p>{title}</p> }));
vi.mock('@/features/catalog/product-card', () => ({ ProductCard: ({ product }: any) => <span>{product.name}</span> }));

it('renders products', () => {
  render(<ProductGrid products={[{ id: 1, name: 'A', description: '', priceCents: 1 }]} />);
  expect(screen.getByText('A')).toBeInTheDocument();
});

it('renders empty state', () => {
  render(<ProductGrid products={[]} />);
  expect(screen.getByText('Nenhum produto disponível')).toBeInTheDocument();
});
