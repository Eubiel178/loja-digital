'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, useToast } from '@/components';
import { apiClient, errorMessages } from '@/lib';

export function BuyButton({ productId, loggedIn }: { productId: number; loggedIn: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  async function buy() {
    if (!loggedIn) {
      router.push(`/login?next=${encodeURIComponent(`/products/${productId}`)}`);
      return;
    }
    setLoading(true);
    try {
      await apiClient('/orders', { method: 'POST', body: { productId } });
      toast({ title: 'Pedido criado', tone: 'success' });
      router.push('/orders');
    } catch (e) {
      toast({ title: errorMessages(e)[0], tone: 'danger' });
      setLoading(false);
    }
  }

  return (
    <Button size="lg" loading={loading} onClick={buy}>
      Comprar
    </Button>
  );
}
