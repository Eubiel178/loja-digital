import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, Heading, Text } from '@/components';
import { RegisterForm } from '@/features/auth';

export const metadata: Metadata = { title: 'Cadastrar' };

export default function RegisterPage() {
  return (
    <Card.Root>
      <Card.Header>
        <Heading level={2}>Criar conta</Heading>
      </Card.Header>
      <Card.Content>
        <RegisterForm />
        <Text variant="small" className="mt-4">
          Já tem conta?{' '}
          <Link href="/login" className="underline">
            Entrar
          </Link>
        </Text>
      </Card.Content>
    </Card.Root>
  );
}
