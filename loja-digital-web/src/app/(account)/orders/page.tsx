import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Alert, Container, Heading } from '@/components';
import { OrderList } from '@/features/orders';
import { getCurrentUser, getOrders } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Meus pedidos', robots: { index: false } };

export default async function OrdersPage() {
  const orders = await getOrders();
  if (!orders) {
    // 401 (stale/invalid cookie) -> login; otherwise API is down.
    if (!(await getCurrentUser())) redirect('/login?next=%2Forders');
    return (
      <Container className="py-8">
        <Alert tone="danger" title="Pedidos indisponíveis">
          Não foi possível carregar seus pedidos agora.
        </Alert>
      </Container>
    );
  }
  return (
    <Container className="py-8">
      <Heading level={1} className="mb-6">
        Meus pedidos
      </Heading>
      <OrderList orders={orders} />
    </Container>
  );
}
