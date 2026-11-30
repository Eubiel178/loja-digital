import type { ReactNode } from 'react';
import { Container } from '@/components';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Container size="md" className="flex justify-center py-12">
      <div className="w-full max-w-md">{children}</div>
    </Container>
  );
}
