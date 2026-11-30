'use client';

import { Button, Container, EmptyState } from '@/components';

export default function RootError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Container className="py-12">
      <EmptyState
        title="Algo deu errado"
        description="Não foi possível carregar esta página."
        action={<Button onClick={reset}>Tentar novamente</Button>}
      />
    </Container>
  );
}
