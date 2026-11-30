import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import '@/styles/globals.css';
import { ToastProvider } from '@/components';
import { SiteFooter, SiteHeader } from '@/features/layout';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: { default: 'Loja Digital', template: '%s | Loja Digital' },
  description: 'Loja de produtos digitais com pagamento via Stripe.',
  openGraph: { title: 'Loja Digital', description: 'Loja de produtos digitais.', type: 'website', locale: 'pt_BR' },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const loggedIn = (await cookies()).has('access_token');
  return (
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col bg-surface text-text antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-fg"
        >
          Pular para o conteúdo
        </a>
        <ToastProvider>
          <SiteHeader loggedIn={loggedIn} />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </ToastProvider>
      </body>
    </html>
  );
}
