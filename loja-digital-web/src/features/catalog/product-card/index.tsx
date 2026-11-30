import Link from "next/link";
import { Button, Card, PriceTag } from "@/components";
import { ProductCover } from "@/features/catalog/product-cover";
import type { Product } from "@/types";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Card.Root interactive>
      <ProductCover productId={product.id} className="rounded-b-none" />

      <Card.Header>
        <Card.Title>{product.name}</Card.Title>

        <Card.Description>{product.description}</Card.Description>
      </Card.Header>

      <Card.Content>
        <PriceTag cents={product.priceCents} />
      </Card.Content>

      <Card.Footer>
        <Button asChild variant="secondary" size="sm">
          <Link href={`/products/${product.id}`}>Ver detalhes</Link>
        </Button>
      </Card.Footer>
    </Card.Root>
  );
}
