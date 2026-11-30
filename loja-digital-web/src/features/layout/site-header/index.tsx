'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Container, ThemeToggle, useToast } from '@/components';
import { apiClient } from '@/lib';

export function SiteHeader({ loggedIn }: { loggedIn: boolean }) {
  const router = useRouter();
  const { toast } = useToast();

  async function logout() {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } catch {
      toast({ title: 'Não foi possível sair', tone: 'danger' });
    }
  }

  return (
    <header className="border-b border-border">
      <Container className="flex flex-col items-center gap-3 py-3 sm:flex-row sm:justify-between sm:gap-4">
        <Link href="/" className="text-lg font-bold text-text">
          Loja <span className="text-primary">Digital</span>
        </Link>
        <nav aria-label="Principal" className="flex flex-wrap items-center justify-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/">Produtos</Link>
          </Button>
          {loggedIn ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/orders">Meus pedidos</Link>
              </Button>
              <Button variant="secondary" size="sm" onClick={logout}>
                Sair
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Entrar</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">Cadastrar</Link>
              </Button>
            </>
          )}
          <ThemeToggle />
        </nav>
      </Container>
    </header>
  );
}
