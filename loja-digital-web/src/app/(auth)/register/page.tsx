import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, Text } from '@/components';
import { RegisterForm } from '@/features/auth';

export const metadata: Metadata = { title: 'Cadastrar' };

export default function RegisterPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Criar conta</CardTitle>
      </CardHeader>
      <CardContent>
        <RegisterForm />
        <Text variant="small" className="mt-4">
          Já tem conta?{' '}
          <Link href="/login" className="underline">
            Entrar
          </Link>
        </Text>
      </CardContent>
    </Card>
  );
}
