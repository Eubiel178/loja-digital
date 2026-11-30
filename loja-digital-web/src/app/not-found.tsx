import Link from 'next/link';
import { Button, Container, EmptyState } from '@/components';

export default function NotFound() {
  return (
    <Container className="py-12">
      <EmptyState
        title="Página não encontrada"
        description="O endereço não existe ou foi removido."
        action={
          <Button asChild>
            <Link href="/">Voltar ao catálogo</Link>
          </Button>
        }
      />
    </Container>
  );
}
