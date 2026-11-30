import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, Text } from '@/components';
import { LoginForm } from '@/features/auth';

export const metadata: Metadata = { title: 'Entrar' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Entrar</CardTitle>
      </CardHeader>
      <CardContent>
        <LoginForm next={next} />
        <Text variant="small" className="mt-4">
          Não tem conta?{' '}
          <Link href="/register" className="underline">
            Cadastre-se
          </Link>
        </Text>
      </CardContent>
    </Card>
  );
}
