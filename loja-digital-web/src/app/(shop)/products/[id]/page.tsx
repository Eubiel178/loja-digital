import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { Container, Heading, PriceTag, Text } from '@/components';
import { ProductCover } from '@/features/catalog';
import { BuyButton } from '@/features/orders';
import { getProduct } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).id);
  if (!product) return { title: 'Produto não encontrado' };
  return {
    title: product.name,
    description: product.description,
    openGraph: { title: product.name, description: product.description },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).id);
  if (!product) notFound();
  const loggedIn = (await cookies()).has('access_token');
  return (
    <Container size="md" className="py-8">
      <div className="grid gap-8 md:grid-cols-2 md:items-stretch">
        <ProductCover productId={product.id} size="lg" />
        <div>
          <Heading level={1}>{product.name}</Heading>
          <Text className="my-4">{product.description}</Text>
          <div className="mb-6 text-xl">
            <PriceTag cents={product.priceCents} />
          </div>
          <BuyButton productId={product.id} loggedIn={loggedIn} />
        </div>
      </div>
    </Container>
  );
}
