import { Badge } from "@/components";
import type { OrderStatus } from "@/types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return status === "paid" ? (
    <Badge tone="success">Pago</Badge>
  ) : (
    <Badge tone="warning">Pendente</Badge>
  );
}
