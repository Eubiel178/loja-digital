import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, Heading, Text } from '@/components';
import { LoginForm } from '@/features/auth';

export const metadata: Metadata = { title: 'Entrar' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <Card.Root>
      <Card.Header>
        <Heading level={2}>Entrar</Heading>
      </Card.Header>
      <Card.Content>
        <LoginForm next={next} />
        <Text variant="small" className="mt-4">
          Não tem conta?{' '}
          <Link href="/register" className="underline">
            Cadastre-se
          </Link>
        </Text>
      </Card.Content>
    </Card.Root>
  );
}
