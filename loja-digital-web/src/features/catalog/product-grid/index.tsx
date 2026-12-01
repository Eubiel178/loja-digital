import { EmptyState } from "@/components";
import { ProductCard } from "@/features/catalog/product-card";
import type { Product } from "@/types";

export function ProductGrid({ products }: { products: Product[] }) {
  if (!products.length)
    return (
      <EmptyState
        title="Nenhum produto disponível"
        description="Volte mais tarde."
      />
    );
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p, i) => (
        <li
          key={p.id}
          className="motion-safe:animate-enter"
          style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}
        >
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
