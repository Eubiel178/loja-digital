import { Card, EmptyState, PriceTag, Text } from "@/components";
import { cn } from "@/lib/cn";
import { OrderStatusBadge } from "@/features/orders/order-status-badge";
import { PayButton } from "@/features/orders/pay-button";
import type { Order } from "@/types";

export function OrderList({
  orders,
  highlightOrderId,
}: {
  orders: Order[];
  highlightOrderId?: number;
}) {
  if (!orders.length)
    return (
      <EmptyState
        title="Você ainda não fez pedidos"
        description="Escolha um produto no catálogo."
      />
    );

  return (
    <ul className="grid gap-3">
      {orders.map((o) => (
        <li key={o.id}>
          <Card.Root
            className={cn(
              o.id === highlightOrderId &&
                "ring-2 ring-success motion-safe:animate-reward",
            )}
          >
            <Card.Content className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-text">{o.productName}</p>
                <Text variant="small">
                  Pedido #{o.id} ·{" "}
                  {new Date(o.createdAt).toLocaleDateString("pt-BR")}
                </Text>
              </div>

              <div className="flex items-center gap-3">
                <PriceTag cents={o.priceCents} />

                <OrderStatusBadge status={o.status} />
                {o.status === "pending" && <PayButton orderId={o.id} />}
              </div>
            </Card.Content>
          </Card.Root>
        </li>
      ))}
    </ul>
  );
}
