'use client';

import { useState } from 'react';
import { Button, useToast } from '@/components';
import { apiClient, errorMessages } from '@/lib';

export function PayButton({ orderId }: { orderId: number }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  async function pay() {
    setLoading(true);
    try {
      const { checkoutUrl } = await apiClient<{ checkoutUrl: string }>(`/orders/${orderId}/checkout`, { method: 'POST' });
      window.location.href = checkoutUrl;
    } catch (e) {
      toast({ title: errorMessages(e)[0], tone: 'danger' });
      setLoading(false);
    }
  }

  return (
    <Button size="sm" loading={loading} onClick={pay}>
      Pagar
    </Button>
  );
}
