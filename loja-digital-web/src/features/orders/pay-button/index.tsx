"use client";

import { useEffect, useState } from "react";
import { Button, useToast } from "@/components";
import { apiClient, errorMessages } from "@/lib";

export function PayButton({ orderId }: { orderId: number }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Restaurada do bfcache apos o redirect do Stripe: sem isso o loading fica travado.
    function onPageShow(e: PageTransitionEvent) {
      if (e.persisted) setLoading(false);
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  async function pay() {
    setLoading(true);
    try {
      const { checkoutUrl } = await apiClient<{ checkoutUrl: string }>(
        `/orders/${orderId}/checkout`,
        { method: "POST" },
      );
      toast({ title: "Redirecionando para pagamento seguro…", tone: "info" });
      window.location.href = checkoutUrl;
    } catch (e) {
      toast({ title: errorMessages(e)[0], tone: "danger" });
      setLoading(false);
    }
  }

  return (
    <Button size="sm" loading={loading} onClick={pay}>
      Pagar
    </Button>
  );
}
