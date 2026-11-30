import { Container, Skeleton } from '@/components';

export default function Loading() {
  return (
    <Container size="md" className="grid gap-4 py-8" aria-busy="true">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-24" />
      <Skeleton className="h-10 w-32" />
    </Container>
  );
}
