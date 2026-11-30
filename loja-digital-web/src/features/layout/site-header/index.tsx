'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button, Container, Dialog, DialogContent, DialogTitle, DialogTrigger, ThemeToggle, useToast } from '@/components';
import { apiClient } from '@/lib';

export function SiteHeader({ loggedIn }: { loggedIn: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);

  async function logout() {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
      setMenuOpen(false);
      router.push('/');
      router.refresh();
    } catch {
      toast({ title: 'Não foi possível sair', tone: 'danger' });
    }
  }

  const links: ReactNode = (
    <>
      <Button asChild variant="ghost" size="sm" onClick={() => setMenuOpen(false)}>
        <Link href="/">Produtos</Link>
      </Button>
      {loggedIn ? (
        <>
          <Button asChild variant="ghost" size="sm" onClick={() => setMenuOpen(false)}>
            <Link href="/orders">Meus pedidos</Link>
          </Button>
          <Button variant="secondary" size="sm" onClick={logout}>
            Sair
          </Button>
        </>
      ) : (
        <>
          <Button asChild variant="ghost" size="sm" onClick={() => setMenuOpen(false)}>
            <Link href="/login">Entrar</Link>
          </Button>
          <Button asChild size="sm" onClick={() => setMenuOpen(false)}>
            <Link href="/register">Cadastrar</Link>
          </Button>
        </>
      )}
    </>
  );

  return (
    <header className="border-b border-border">
      <Container className="flex items-center justify-between gap-4 py-3">
        <Link href="/" className="text-lg font-bold text-text">
          Loja <span className="text-primary">Digital</span>
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-2 sm:flex">
          {links}
          <ThemeToggle />
        </nav>
        <div className="flex items-center gap-2 sm:hidden">
          <ThemeToggle />
          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm" aria-label="Abrir menu">
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Menu</DialogTitle>
              <nav aria-label="Principal" className="flex flex-col items-stretch gap-2">
                {links}
              </nav>
            </DialogContent>
          </Dialog>
        </div>
      </Container>
    </header>
  );
}
