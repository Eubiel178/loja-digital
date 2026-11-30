import type { Metadata } from 'next';
import { Alert, Container, Heading } from '@/components';
import { ProductGrid } from '@/features/catalog';
import { getProducts } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Produtos', description: 'Catálogo de produtos digitais.' };

export default async function CatalogPage() {
  const products = await getProducts();
  return (
    <Container className="py-8">
      <Heading level={1} className="mb-6">
        Produtos
      </Heading>
      {products ? (
        <ProductGrid products={products} />
      ) : (
        <Alert tone="danger" title="Catálogo indisponível">
          Não foi possível carregar os produtos agora. Tente novamente em instantes.
        </Alert>
      )}
    </Container>
  );
}
