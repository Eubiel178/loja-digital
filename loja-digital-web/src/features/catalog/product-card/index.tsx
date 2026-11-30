import Link from 'next/link';
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, PriceTag } from '@/components';
import type { Product } from '@/types';

export function ProductCard({ product }: { product: Product }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{product.name}</CardTitle>
        <CardDescription>{product.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <PriceTag cents={product.priceCents} />
      </CardContent>
      <CardFooter>
        <Button asChild variant="secondary" size="sm">
          <Link href={`/products/${product.id}`}>Ver detalhes</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
