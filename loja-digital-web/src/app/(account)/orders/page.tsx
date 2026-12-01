import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { Alert, Container, Heading } from '@/components';
import { OrderList } from '@/features/orders';
import { getCurrentUser, getOrderPaymentResult, getOrders } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Meus pedidos', robots: { index: false } };

function paymentBanner(result: Awaited<ReturnType<typeof getOrderPaymentResult>>): ReactNode {
  if (!result.ok) {
    return (
      <Alert tone="danger" title="Não foi possível confirmar o pagamento agora">
        Atualize a página em instantes para tentar de novo.
      </Alert>
    );
  }
  if (result.data.status === 'paid') {
    return (
      <Alert tone="success" title="Pagamento confirmado" className="motion-safe:animate-reward">
        <span className="flex items-center gap-2">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          Seu pedido já está marcado como pago.
        </span>
      </Alert>
    );
  }
  return (
    <Alert tone="warning" title="Pagamento pendente">
      Ainda não identificamos a confirmação do pagamento. Atualize a página em instantes.
    </Alert>
  );
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const { paid } = await searchParams;
  // Returning from Stripe Checkout: check this order's payment now, so the list below
  // already shows "paid" even if the webhook is delayed or fails to reach this deploy.
  const paymentCheck = paid ? await getOrderPaymentResult(paid) : null;

  const highlightOrderId = paymentCheck?.ok && paymentCheck.data.status === 'paid' && paid ? Number(paid) : undefined;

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
      {paymentCheck && <div className="mb-6">{paymentBanner(paymentCheck)}</div>}
      <OrderList orders={orders} highlightOrderId={highlightOrderId} />
    </Container>
  );
}
