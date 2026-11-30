import { EmptyState } from '@/components';
import { ProductCard } from '@/features/catalog/product-card';
import type { Product } from '@/types';

export function ProductGrid({ products }: { products: Product[] }) {
  if (!products.length) return <EmptyState title="Nenhum produto disponível" description="Volte mais tarde." />;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
