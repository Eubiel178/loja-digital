import { Container, Skeleton } from '@/components';

export default function Loading() {
  return (
    <Container className="grid gap-3 py-8" aria-busy="true">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-20" />
      ))}
    </Container>
  );
}
