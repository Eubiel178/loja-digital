'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, useToast } from '@/components';
import { apiClient, errorMessages } from '@/lib';

export function PayButton({ orderId }: { orderId: number }) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  async function pay() {
    setLoading(true);
    try {
      await apiClient(`/orders/${orderId}/simulate-payment`, { method: 'POST' });
      toast({ title: 'Pagamento confirmado', tone: 'success' });
      router.refresh();
    } catch (e) {
      toast({ title: errorMessages(e)[0], tone: 'danger' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="sm" loading={loading} onClick={pay}>
      Simular pagamento
    </Button>
  );
}
