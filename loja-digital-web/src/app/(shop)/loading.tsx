import { Container, Skeleton } from '@/components';

export default function Loading() {
  return (
    <Container className="grid gap-4 py-8 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-40" />
      ))}
    </Container>
  );
}
