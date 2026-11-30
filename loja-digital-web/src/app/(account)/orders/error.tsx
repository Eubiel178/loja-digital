'use client';

import { Button, Container, EmptyState } from '@/components';

export default function OrdersError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Container className="py-12">
      <EmptyState
        title="Erro ao carregar pedidos"
        description="Tente novamente."
        action={<Button onClick={reset}>Tentar novamente</Button>}
      />
    </Container>
  );
}
